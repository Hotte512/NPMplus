// Hotte: domain names (e.g. DynDNS) in access list rules. nginx only takes addresses, so the names are
// resolved here, kept in a cache and expanded to their current addresses when a config is generated. A timer
// resolves them again every few minutes and regenerates the proxy hosts whose addresses changed.
import { promises as dns } from "node:dns";
import { nginx as logger } from "../logger.js";
import proxyHostModel from "../models/proxy_host.js";

const INTERVAL = 5 * 60 * 1000;
const TIMEOUT = 5000;
const hostnamePattern = /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/iu;

const cache = new Map(); // hostname -> sorted addresses (string[])
const checks = new Map(); // hostname -> {checked_on, error} of the last lookup, shown in the ui
let timer = null;
let running = false;

const isHostname = (address) => typeof address === "string" && hostnamePattern.test(address.trim());

const withTimeout = (promise) =>
	Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), TIMEOUT))]);

/**
 * @param   {String} hostname
 * @returns {Promise<String[]|null>}  null if the lookup failed (the cached addresses stay)
 */
const lookup = async (hostname) => {
	const results = await Promise.allSettled([
		withTimeout(dns.resolve4(hostname)),
		withTimeout(dns.resolve6(hostname)),
	]);
	const addresses = results.filter((r) => r.status === "fulfilled").flatMap((r) => r.value);
	if (addresses.length > 0) return [...new Set(addresses)].sort();
	// NXDOMAIN / no records: the name has no addresses (anymore); other errors keep the old ones
	const gone = results.every((r) => ["ENOTFOUND", "ENODATA"].includes(r.reason?.code));
	return gone ? [] : null;
};

/**
 * Resolves the given names, returns true if an address changed
 *
 * @param   {Iterable<String>} hostnames
 * @param   {Boolean}          [onlyMissing]  skip names that are already in the cache
 * @returns {Promise<Boolean>}
 */
const resolve = async (hostnames, onlyMissing = false) => {
	let changed = false;
	for (const name of new Set([...hostnames].map((h) => h.trim().toLowerCase()))) {
		if (onlyMissing && cache.has(name)) continue;
		const addresses = await lookup(name);
		checks.set(name, {
			checked_on: new Date().toISOString(),
			error: addresses === null ? "lookup failed" : addresses.length === 0 ? "no addresses" : "",
		});
		if (addresses === null) {
			if (!cache.has(name)) cache.set(name, []);
			logger.warn(`Access list domain ${name} could not be resolved, keeping its last addresses`);
			continue;
		}
		if (JSON.stringify(cache.get(name)) !== JSON.stringify(addresses)) {
			changed = changed || cache.has(name);
			cache.set(name, addresses);
		}
	}
	return changed;
};

/**
 * Replaces rules with a domain name by one rule per current address (none if it is not resolved)
 *
 * @param   {Array} clients
 * @returns {Array}
 */
const expandClients = (clients) =>
	(clients || []).flatMap((client) =>
		isHostname(client.address)
			? (cache.get(client.address.trim().toLowerCase()) ?? []).map((address) => ({ ...client, address }))
			: [client],
	);

/**
 * Makes sure the names used by these access lists are resolved before a config is generated
 *
 * @param   {Array} accessLists
 * @returns {Promise}
 */
const ensureResolved = (accessLists) =>
	resolve(
		(accessLists || []).flatMap((l) => (l.clients || []).map((c) => c.address).filter(isHostname)),
		true,
	);

/**
 * Timer: resolve all names again and regenerate the proxy hosts that use a name whose addresses changed
 */
const refresh = async (force = false) => {
	if (running) return;
	running = true;
	try {
		const rows = await proxyHostModel
			.query()
			.where("enabled", true)
			.withGraphFetched("[certificate, access_lists.[clients,items], locations.access_lists.[clients,items]]");
		const usesName = (host) =>
			[...(host.access_lists || []), ...(host.locations || []).flatMap((l) => l.access_lists || [])].some((l) =>
				(l.clients || []).some((c) => isHostname(c.address)),
			);
		const hosts = rows.filter(usesName);
		if (hosts.length === 0) return;

		const names = hosts.flatMap((host) =>
			[...(host.access_lists || []), ...(host.locations || []).flatMap((l) => l.access_lists || [])].flatMap(
				(l) => (l.clients || []).map((c) => c.address).filter(isHostname),
			),
		);
		// at startup the configs on disk may still hold addresses from before the restart
		if (!(await resolve(names)) && !force) return;

		logger.info(`Access list domains changed their addresses, regenerating ${hosts.length} proxy host(s)`);
		const { default: internalNginx } = await import("./nginx.js");
		for (const host of hosts) {
			try {
				await internalNginx.configure(proxyHostModel, "proxy_host", host, { skipReload: true });
			} catch (err) {
				logger.error(`Could not regenerate proxy host ${host.id}: ${err.message}`);
			}
		}
		await internalNginx.reload();
	} catch (err) {
		logger.error(`Access list domains: ${err.message}`);
	} finally {
		running = false;
	}
};

/**
 * Current addresses and last check of every name used in access list rules
 *
 * @param   {Access} access
 * @returns {Promise<Object[]>}
 */
const getStatus = async (access) => {
	access.can("access_lists:view");
	const { default: accessListClientModel } = await import("../models/access_list_client.js");
	const names = new Set(
		(await accessListClientModel.query().select("address"))
			.map((c) => c.address?.trim().toLowerCase())
			.filter(isHostname),
	);
	return [...names].sort().map((name) => ({
		name,
		addresses: cache.get(name) ?? [],
		checked_on: checks.get(name)?.checked_on ?? null,
		error: checks.get(name)?.error ?? "",
	}));
};

const initTimer = () => {
	if (timer) return;
	timer = setInterval(() => refresh(), INTERVAL);
};

export default { ensureResolved, expandClients, getStatus, initTimer, isHostname, refresh, resolve };
