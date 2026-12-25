// Hotte: local DNS records on other DNS servers than a UniFi gateway. Every client offers the same calls as the
// UniFi client (list/create/update/remove with policy objects), so the sync in internal/unifi-dns.js stays the same.
// Record ids are the entries themselves, an update returns the new id.
import { isIP } from "node:net";
import { request } from "undici";
import { createClient as createUnifiClient, dispatcherFor, insecureTransport, policyFor } from "./unifi.js";

const TRAILING_SLASHES = /\/+$/u;
const WHITESPACE = /\s+/u;
const RETRIES = 15;
const RETRY_DELAY = 2000;
const RETRY_CODES = new Set(["ECONNREFUSED", "ECONNRESET", "UND_ERR_SOCKET", "UND_ERR_CLOSED", "EPIPE"]);
const NAMES = { unifi: "UniFi", pihole: "Pi-hole", adguard: "AdGuard Home" };

const providerName = (config) => NAMES[config?.provider] ?? NAMES.unifi;

/**
 * @param {Object} config
 * @returns {Function} (method, url, {headers, body}) => {status, json}
 */
const caller =
	(config) =>
	async (method, url, { headers = {}, body } = {}) => {
		const insecure = insecureTransport(config);
		if (insecure) {
			await request(config.url, { method: "HEAD", dispatcher: dispatcherFor(config), headersTimeout: 5000 })
				.then((res) => res.body.dump())
				.catch(() => {});
			throw new Error(
				insecure.replace("UniFi DNS", providerName(config)).replace("UniFi API Guard", "a local proxy"),
			);
		}
		const res = await request(url, {
			method,
			headers: {
				Accept: "application/json",
				...(body ? { "Content-Type": "application/json" } : {}),
				...headers,
			},
			body: body ? JSON.stringify(body) : undefined,
			dispatcher: dispatcherFor(config),
			headersTimeout: 15000,
			bodyTimeout: 15000,
		});
		const text = await res.body.text();
		let json = null;
		try {
			json = text ? JSON.parse(text) : null;
		} catch {}
		return { status: res.statusCode, json, text };
	};

const fail = (name, method, path, res) => {
	const msg = res.json?.error?.message ?? res.json?.message ?? res.text ?? "";
	const err = new Error(`${name} API ${method} ${path}: ${res.status} ${String(msg).slice(0, 200)}`.trim());
	err.statusCode = res.status;
	return err;
};

/**
 * Pi-hole v6: A/AAAA records in dns.hosts ("ip name"), CNAMEs in dns.cnameRecords ("name,target[,ttl]").
 * The api key field holds the password or an app password.
 */
const createPiholeClient = (config) => {
	const base = `${config.url.replace(TRAILING_SLASHES, "")}/api`;
	const call = caller(config);
	let sid = null;

	const auth = async () => {
		if (sid) return sid;
		const res = await call("POST", `${base}/auth`, { body: { password: config.api_key } });
		if (res.status >= 400 || !res.json?.session?.valid) throw fail("Pi-hole", "POST", "/auth", res);
		sid = res.json.session.sid ?? "";
		return sid;
	};
	// Pi-hole restarts its DNS service (FTL) after some config changes; while it is down calls are retried, after a
	// restart the session is gone and a new one is requested
	const api = async (method, path) => {
		for (let attempt = 0; ; attempt++) {
			try {
				const res = await call(method, `${base}${path}`, { headers: { "X-FTL-SID": await auth() } });
				if (res.status === 401 && attempt < RETRIES) {
					sid = null;
					continue;
				}
				if (res.status >= 400) throw fail("Pi-hole", method, path, res);
				return res.json;
			} catch (err) {
				if (err.statusCode || !RETRY_CODES.has(err.code) || attempt >= RETRIES) throw err;
				sid = null;
				await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY));
			}
		}
	};

	const entryFor = (domain, target, ttl) =>
		isIP(target)
			? { key: "hosts", value: `${target} ${domain}` }
			: { key: "cnameRecords", value: ttl ? `${domain},${target},${ttl}` : `${domain},${target}` };
	const idOf = ({ key, value }) => `${key}|${value}`;
	const parseId = (id) => {
		const i = id.indexOf("|");
		return { key: id.slice(0, i), value: id.slice(i + 1) };
	};

	const create = async (domain, target, ttl) => {
		const entry = entryFor(domain, target, ttl);
		await api("PUT", `/config/dns/${entry.key}/${encodeURIComponent(entry.value)}`);
		return idOf(entry);
	};
	const remove = async (id) => {
		const { key, value } = parseId(id);
		try {
			await api("DELETE", `/config/dns/${key}/${encodeURIComponent(value)}`);
		} catch (err) {
			if (err.statusCode !== 404) throw err;
		}
		return null;
	};

	return {
		list: async () => {
			const hosts = (await api("GET", "/config/dns/hosts"))?.config?.dns?.hosts ?? [];
			const cnames = (await api("GET", "/config/dns/cnameRecords"))?.config?.dns?.cnameRecords ?? [];
			const policies = [];
			for (const value of hosts) {
				const [ip, ...names] = value.trim().split(WHITESPACE);
				for (const name of names) {
					const policy = { id: idOf({ key: "hosts", value }), ...policyFor(name, ip) };
					// a line with several names is never taken over, removing it would remove the other names
					if (names.length > 1) policy.type = "SHARED_HOSTS_LINE";
					policies.push(policy);
				}
			}
			for (const value of cnames) {
				const [name, target, ttl] = value.split(",").map((part) => part.trim());
				policies.push({
					id: idOf({ key: "cnameRecords", value }),
					...policyFor(name, target, Number(ttl) || 0),
				});
			}
			return policies;
		},
		create,
		// an entry is its own id: remove the old one, add the new one
		update: async (id, domain, target, ttl) => {
			await remove(id);
			return create(domain, target, ttl);
		},
		remove,
		close: async () => {
			if (!sid) return;
			await call("DELETE", `${base}/auth`, { headers: { "X-FTL-SID": sid } }).catch(() => {});
			sid = null;
		},
	};
};

/**
 * AdGuard Home: dns rewrites (an ip becomes an A/AAAA answer, a name a CNAME). Username and password via basic auth.
 */
const createAdguardClient = (config) => {
	const base = `${config.url.replace(TRAILING_SLASHES, "")}/control`;
	const call = caller(config);
	const authorization = `Basic ${Buffer.from(`${config.username ?? ""}:${config.api_key}`).toString("base64")}`;
	const api = async (method, path, body) => {
		const res = await call(method, `${base}${path}`, { headers: { Authorization: authorization }, body });
		if (res.status >= 400) throw fail("AdGuard Home", method, path, res);
		return res.json;
	};
	const idOf = (domain, answer) => `${domain}|${answer}`;
	const parseId = (id) => {
		const i = id.lastIndexOf("|");
		return { domain: id.slice(0, i), answer: id.slice(i + 1) };
	};

	return {
		list: async () =>
			((await api("GET", "/rewrite/list")) ?? []).map((r) => ({
				id: idOf(r.domain, r.answer),
				...policyFor(r.domain, r.answer),
			})),
		create: async (domain, target) => {
			await api("POST", "/rewrite/add", { domain, answer: target });
			return idOf(domain, target);
		},
		update: async (id, domain, target) => {
			await api("PUT", "/rewrite/update", { target: parseId(id), update: { domain, answer: target } });
			return idOf(domain, target);
		},
		remove: async (id) => {
			await api("POST", "/rewrite/delete", parseId(id));
			return null;
		},
	};
};

/**
 * @param   {Object} config  dns config row, provider unifi (default), pihole or adguard
 * @returns {Object} client with list/create/update/remove and optionally close
 */
const createDnsClient = (config) => {
	if (config.provider === "pihole") return createPiholeClient(config);
	if (config.provider === "adguard") return createAdguardClient(config);
	const client = createUnifiClient(config);
	return { ...client, update: async (...args) => void (await client.update(...args)) };
};

export { createDnsClient, providerName };
