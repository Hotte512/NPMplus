// Hotte: simulates which visitors get through a combination of access lists, with the same merge rules as
// backend/internal/proxy-host-access-list.js (buildAclFile) and the order nginx applies them in
// (countries first, then IP rules and password, "satisfy any" from the first list).

const PSEUDO = new Set(["private", "cgnat", "unknown"]);

const ipv4ToInt = (ip) => {
	const parts = ip.split(".").map(Number);
	if (parts.length !== 4 || parts.some((p) => !Number.isInteger(p) || p < 0 || p > 255)) return null;
	return ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0;
};

const matches = (address, ip) => {
	const a = address.trim().toLowerCase();
	if (a === "all" || a === ip.trim().toLowerCase()) return true;
	const [net, bits = "32"] = a.split("/");
	const n = ipv4ToInt(net);
	const i = ipv4ToInt(ip);
	if (n === null || i === null) return false;
	const b = Number(bits);
	if (!Number.isInteger(b) || b < 0 || b > 32) return false;
	const mask = b === 0 ? 0 : (0xffffffff << (32 - b)) >>> 0;
	return (n & mask) === (i & mask);
};

const isPrivate = (address) =>
	["10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16", "127.0.0.0/8"].some((range) =>
		matches(range, address.split("/")[0]),
	);

export function mergeAccessLists(lists) {
	const first = lists[0];
	const last = (first?.clients || []).at(-1);
	const catchAll = last?.directive === "allow" && last?.address?.trim().toLowerCase() === "all" ? "allow" : "deny";
	const rules = lists
		.flatMap((l) => (l.clients || []).map((c) => ({ ...c, list: l.name })))
		.filter((c) => c.address?.trim().toLowerCase() !== "all");
	const set = (mode) =>
		new Set(lists.filter((l) => (l.npmplusGeoMode ?? "deny") === mode).flatMap((l) => l.npmplusGeoCountries || []));
	const whitelist = lists.some((l) => l.npmplusGeoMode === "allow");
	const allow = whitelist ? set("allow").difference(set("deny")) : new Set();
	const deny = whitelist ? new Set() : set("deny");
	return {
		first,
		rules: rules.length ? [...rules, { directive: catchAll, address: "all" }] : [],
		hasAuth: lists.some((l) => l.items?.length > 0),
		satisfyAny: Boolean(first?.satisfyAny),
		whitelist,
		allow,
		deny,
		geoStatus: first?.npmplusGeoStatus ?? 444,
		bypass: lists
			.filter((l) => l.npmplusGeoBypass)
			.flatMap((l) => l.clients || [])
			.filter((c) => c.directive === "allow" && c.address?.trim().toLowerCase() !== "all")
			.map((c) => c.address.trim()),
	};
}

const decide = (merged, visitor) => {
	const { rules, hasAuth, satisfyAny, whitelist, allow, deny } = merged;
	const geoActive = whitelist || deny.size > 0;
	const bypassed = merged.bypass.some((address) => matches(address, visitor.ip));
	if (geoActive && !bypassed && (whitelist ? !allow.has(visitor.country) : deny.has(visitor.country))) return "geo";
	const hasRules = rules.length > 0;
	const ipOk = hasRules ? rules.find((r) => matches(r.address, visitor.ip))?.directive === "allow" : true;
	if (!hasRules && !hasAuth) return "open";
	if (satisfyAny && hasRules && hasAuth) return ipOk ? "open" : "password";
	if (!ipOk) return "ip";
	return hasAuth ? "password" : "open";
};

// visitors: home network (an address of the first private allow rule, else 192.168.1.10), outside from an
// allowed country (or any country without geoblocking) and outside from another country
const isHostname = (address) => /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(address.trim());
const isCgnat = (ip) => matches("100.64.0.0/10", ip);

// a sample address inside an allow rule: the address itself, or .10 in a network
const sampleIp = (address) => {
	const [net, bits] = address.split("/");
	return bits && Number(bits) < 32 ? net.replace(/\.0$/u, ".10") : net;
};

export function testVisitor(merged, ip, country) {
	if (ipv4ToInt(ip) === null) return null;
	const where = isPrivate(ip) ? "private" : isCgnat(ip) ? "cgnat" : (country || "XX").toUpperCase();
	return decide(merged, { ip, country: where });
}

export function previewAccess(lists) {
	const merged = mergeAccessLists(lists);
	const countries = [...merged.allow].filter((c) => !PSEUDO.has(c));
	const visitors = [];
	for (const rule of merged.rules) {
		if (rule.directive !== "allow" || rule.address === "all") continue;
		if (isHostname(rule.address) && !visitors.some((v) => v.ip === rule.address.trim())) {
			// Hotte: domain name (DynDNS), resolved by the backend; its current address counts as allowed
			visitors.push({ key: "rule-hostname", ip: rule.address.trim(), list: rule.list, country: "XX" });
			continue;
		}
		const ip = sampleIp(rule.address.trim());
		if (ipv4ToInt(ip) === null || visitors.some((v) => v.ip === ip)) continue;
		if (isPrivate(ip) || isCgnat(ip)) {
			visitors.push({ key: "rule-private", ip, list: rule.list, country: isCgnat(ip) ? "cgnat" : "private" });
		} else if (
			merged.bypass.some((address) => matches(address, ip)) &&
			(merged.whitelist || merged.deny.size > 0)
		) {
			visitors.push({ key: "rule-public-bypass", ip, list: rule.list, country: "XX" });
		} else {
			const country = merged.whitelist ? (countries[0] ?? "XX") : "XX";
			visitors.push({
				key: merged.whitelist && countries.length ? "rule-public-country" : "rule-public",
				ip,
				list: rule.list,
				country,
			});
		}
	}
	if (!visitors.some((v) => v.key === "rule-private"))
		visitors.unshift({ key: "home", ip: "192.168.1.10", country: "private" });
	if (merged.whitelist) {
		if (countries.length)
			visitors.push({ key: "outside-allowed", ip: "203.0.113.10", country: countries[0], countries });
		visitors.push({ key: "outside-other", ip: "198.51.100.10", country: "XX" });
	} else if (merged.deny.size > 0) {
		visitors.push({ key: "outside", ip: "203.0.113.10", country: "XX" });
		visitors.push({
			key: "outside-denied",
			ip: "198.51.100.10",
			country: [...merged.deny].find((c) => !PSEUDO.has(c)) ?? "XX",
			countries: [...merged.deny],
		});
	} else {
		visitors.push({ key: "outside", ip: "203.0.113.10", country: "XX" });
	}
	const hints = [];
	if (merged.whitelist && !merged.allow.has("private")) hints.push("no-private");
	if (merged.whitelist && countries.length === 0) hints.push("only-private");
	if (lists.slice(1).some((l) => l.satisfyAny) && !merged.satisfyAny) hints.push("satisfy-not-first");
	const rows = visitors.map((v) => ({ ...v, result: decide(merged, v) }));
	if (merged.whitelist && rows.some((r) => r.key === "outside-allowed" && r.result === "ip"))
		hints.push("geo-only-restricts");
	return {
		merged,
		rows,
		hints,
	};
}
