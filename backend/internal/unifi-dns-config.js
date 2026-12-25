import db from "../db.js";
import errs from "../lib/error.js";
import { normalizeFingerprint } from "../lib/unifi.js";
import { registerSecret } from "../logger.js";
import internalAuditLog from "./audit-log.js";
import internalUnifiDns from "./unifi-dns.js";

const TABLE = "npmplus_unifi_dns_config";
const SHA256_HEX = /^[0-9a-f]{64}$/u;
const TRAILING_SLASHES = /\/+$/u;

/**
 * The api key is write only: never part of a response or the audit log
 *
 * @param   {Object} row
 * @returns {Object}
 */
const redact = ({ id, api_key, ...row }) => ({
	...row,
	enabled: Boolean(row.enabled),
	verify_tls: Boolean(row.verify_tls),
	api_key_set: Boolean(api_key),
});

const internalUnifiDnsConfig = {
	/**
	 * @param   {Access}  access
	 * @returns {Promise<Object>}
	 */
	get: async (access) => {
		access.canAdmin();
		const row = await db()(TABLE).where({ id: 1 }).first();
		if (!row) throw new errs.ItemNotFoundError("unifi-dns");
		return redact(row);
	},

	/**
	 * Saves the config and syncs all proxy hosts, sync errors are reported to the user (the config is saved anyway).
	 * An empty api key keeps the stored one.
	 *
	 * @param   {Access}  access
	 * @param   {Object}  data
	 * @returns {Promise<Object>}
	 */
	update: async (access, data) => {
		access.canAdmin();
		const { api_key, api_key_set, ...values } = data;
		// before saving: a failed sql query would log the new key
		registerSecret(api_key);
		if (values.tls_fingerprint !== undefined) {
			values.tls_fingerprint = normalizeFingerprint(values.tls_fingerprint);
			if (values.tls_fingerprint && !SHA256_HEX.test(values.tls_fingerprint)) {
				throw new errs.ValidationError("The TLS fingerprint must be a SHA-256 fingerprint (64 hex digits)");
			}
		}
		if (api_key) {
			values.api_key = api_key;
		} else if (values.url !== undefined || values.provider !== undefined) {
			// the stored key only goes to the address (and kind of server) it was entered for
			const stored = await db()(TABLE).where({ id: 1 }).first();
			const url = values.url ?? stored?.url ?? "";
			if (
				stored?.api_key &&
				stored.url &&
				(url.replace(TRAILING_SLASHES, "") !== stored.url.replace(TRAILING_SLASHES, "") ||
					(values.provider ?? stored.provider) !== stored.provider)
			) {
				throw new errs.ValidationError("The URL or DNS server type changed, please enter the API key again");
			}
		}
		// Hotte: the own records belong to the server they were created on; after switching the server (or its url)
		// they are created anew there, the old ones stay on the old server
		const before = await db()(TABLE).where({ id: 1 }).first();
		const moved =
			before &&
			((values.provider !== undefined && values.provider !== before.provider) ||
				(values.url !== undefined &&
					values.url.replace(TRAILING_SLASHES, "") !== before.url.replace(TRAILING_SLASHES, "")));
		if (Object.keys(values).length > 0) await db()(TABLE).where({ id: 1 }).update(values);
		if (moved) await db()("npmplus_unifi_dns_record").delete();

		const row = await internalUnifiDnsConfig.get(access);
		await internalAuditLog.add(access, {
			action: "updated",
			object_type: "setting",
			meta: { id: "unifi-dns", ...row },
		});

		const errors = await internalUnifiDns.syncAll();
		if (errors.length > 0) {
			throw new errs.ValidationError(`Saved, but the UniFi DNS sync failed: ${errors.join("; ")}`);
		}
		return row;
	},
};

export default internalUnifiDnsConfig;
