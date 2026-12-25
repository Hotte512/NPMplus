import { remoteVersion as logger } from "../logger.js";
import pjson from "../package.json" with { type: "json" };

// set by the Hotte build: { version: "2026.12.16-1", upstream: "develop-b7ef3386" }
const local = pjson.hotte ?? {};
const VERSION = /^hotte-v(?<year>\d{4})\.(?<month>\d{2})\.(?<day>\d{2})-(?<build>\d+)$/u;
const TAGS_URL = "https://api.github.com/repos/Hotte512/NPMplus/git/matching-refs/tags/";
// image channel set by the installer: stable (released after 3 days), main (newest build) or a fixed version
const CHANNEL = (process.env.HOTTE_CHANNEL || "main").trim();
// stable compares with hotte-stable-v<version>, main with hotte-v<version>, a fixed version with nothing
const TAG_PREFIX = { stable: "hotte-stable-v", main: "hotte-v" }[CHANNEL] ?? null;

/**
 * "2026.12.16-1" => sortable number, null if it is not a Hotte version
 *
 * @param   {String} version
 * @returns {Number|null}
 */
const rank = (version) => {
	const g = VERSION.exec(`hotte-v${version}`)?.groups;
	return g ? Number(`${g.year}${g.month}${g.day}`) * 1000 + Number(g.build) : null;
};

const internalHotteVersion = {
	cache_timeout: 1000 * 60 * 60, // 1 hour
	retry_timeout: 1000 * 60 * 6, // 6 minutes
	latest: null,
	next_fetch_time: 0,

	/**
	 * Installed Hotte version and the newest published one (git tags hotte-v<version> of the Hotte repository)
	 *
	 * @returns {Promise<Object>}
	 */
	get: async () => {
		const current = local.version || pjson.version;
		if (TAG_PREFIX && rank(current) !== null && Date.now() >= internalHotteVersion.next_fetch_time) {
			internalHotteVersion.next_fetch_time = Date.now() + internalHotteVersion.retry_timeout;
			try {
				const response = await fetch(`${TAGS_URL}${TAG_PREFIX}`, {
					headers: { "User-Agent": `NPMplus-Hotte/${current}` },
					signal: AbortSignal.timeout(10000),
				});
				if (!response.ok) throw new Error(`Status code: ${response.status}`);
				const versions = (await response.json())
					.map((ref) => ref.ref?.replace(`refs/tags/${TAG_PREFIX}`, ""))
					.filter((version) => rank(version) !== null)
					.sort((a, b) => rank(b) - rank(a));
				internalHotteVersion.latest = versions[0] ?? null;
				internalHotteVersion.next_fetch_time = Date.now() + internalHotteVersion.cache_timeout;
			} catch (error) {
				logger.error("Failed to fetch the latest Hotte version:", error.message);
			}
		}

		const latest = internalHotteVersion.latest;
		return {
			current,
			latest: latest ?? "unknown",
			update_available: Boolean(latest) && rank(current) !== null && rank(latest) > rank(current),
			upstream: local.upstream ?? "",
			channel: CHANNEL,
			// false for installations from before the channels: they stay on hotte-main until the installer runs again
			channel_set: Boolean(process.env.HOTTE_CHANNEL?.trim()),
		};
	},
};

export default internalHotteVersion;
