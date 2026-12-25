// Hotte: anonymous usage ping. Once a day this installation downloads a 1-byte file from a GitHub release of the
// Hotte repository; GitHub counts the downloads per file, that count is the only result. Nothing is sent: no id,
// no host name, no configuration. On by default, off via the settings or HOTTE_USAGE_PING=false.
import { readFile, writeFile } from "node:fs/promises";
import db from "../db.js";
import { global as logger } from "../logger.js";
import pjson from "../package.json" with { type: "json" };
import internalAuditLog from "./audit-log.js";

const TABLE = "npmplus_hotte_settings";
const STATE_FILE = "/data/hotte-usage-ping.json";
const BASE_URL = "https://github.com/Hotte512/NPMplus/releases/download/usage-ping/";
const CHECK_INTERVAL = 60 * 60 * 1000; // hourly check, ping at most every 20 hours
const MIN_GAP = 20 * 60 * 60 * 1000;

const channel = () => ((process.env.HOTTE_CHANNEL || "main").trim() === "stable" ? "stable" : "main");
const forcedOff = () => ["false", "0", "no", "off"].includes((process.env.HOTTE_USAGE_PING ?? "").trim().toLowerCase());
const url = () => `${BASE_URL}ping-${channel()}`;

const readState = async () => {
	try {
		return JSON.parse(await readFile(STATE_FILE, "utf8"));
	} catch {
		return {};
	}
};

const enabled = async () => {
	if (forcedOff()) return false;
	const row = await db()(TABLE).where({ id: 1 }).first();
	return row ? Boolean(row.usage_ping) : true;
};

const ping = async () => {
	try {
		if (!(await enabled())) return;
		const state = await readState();
		if (state.last && Date.now() - new Date(state.last).getTime() < MIN_GAP) return;
		const version = pjson.hotte?.version || pjson.version;
		const res = await fetch(url(), {
			headers: { "User-Agent": `NPMplus-Hotte/${version}` },
			signal: AbortSignal.timeout(5000),
		});
		await res.body?.cancel();
		// also a failed download counts as done for today, so an unreachable GitHub is not asked every hour
		await writeFile(STATE_FILE, JSON.stringify({ last: new Date().toISOString() }));
	} catch {
		// offline or blocked: ignored, the ping must never disturb anything
	}
};

let timer = null;

const internalHotteUsagePing = {
	initTimer: () => {
		if (timer) return;
		// first check 10 to 60 minutes after the start, so restarts and many installations spread out
		setTimeout(ping, (10 + Math.random() * 50) * 60 * 1000).unref?.();
		timer = setInterval(ping, CHECK_INTERVAL);
		timer.unref?.();
	},

	/**
	 * @param   {Access} access
	 * @returns {Promise<Object>}
	 */
	get: async (access) => {
		access.canAdmin();
		const row = await db()(TABLE).where({ id: 1 }).first();
		const state = await readState();
		return {
			usage_ping: row ? Boolean(row.usage_ping) : true,
			usage_ping_forced_off: forcedOff(),
			usage_ping_url: url(),
			usage_ping_last: state.last ?? null,
		};
	},

	/**
	 * @param   {Access} access
	 * @param   {Object} data
	 * @returns {Promise<Object>}
	 */
	update: async (access, data) => {
		access.canAdmin();
		await db()(TABLE)
			.insert({ id: 1, usage_ping: Boolean(data.usage_ping) })
			.onConflict("id")
			.merge();
		const result = await internalHotteUsagePing.get(access);
		await internalAuditLog.add(access, {
			action: "updated",
			object_type: "setting",
			meta: { id: "hotte", usage_ping: result.usage_ping },
		});
		logger.info(`Anonymous usage ping ${result.usage_ping ? "on" : "off"}`);
		return result;
	},
};

export default internalHotteUsagePing;
