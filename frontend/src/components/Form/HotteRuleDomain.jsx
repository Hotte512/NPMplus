import { useQuery } from "@tanstack/react-query";
import { getAccessListDomains } from "src/api/backend";
import { T } from "src/locale";

const HOSTNAME = /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;

export const isRuleDomain = (address) => HOSTNAME.test((address ?? "").trim());

const minutesAgo = (iso) => Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));

// Hotte: shows the addresses a domain name in an access list rule currently resolves to
export function HotteRuleDomain({ address }) {
	const name = (address ?? "").trim().toLowerCase();
	const { data } = useQuery({
		queryKey: ["access-list-domains"],
		queryFn: getAccessListDomains,
		staleTime: 60 * 1000,
		enabled: isRuleDomain(name),
	});
	if (!isRuleDomain(name)) return null;
	const entry = data?.find((d) => d.name === name);
	if (!entry?.checkedOn) {
		return (
			<div className="form-hint mt-n1 mb-2">
				<T id="hotte.rule-domain.pending" />
			</div>
		);
	}
	const ago = minutesAgo(entry.checkedOn);
	if (entry.addresses.length === 0) {
		return (
			<div className="form-hint text-warning mt-n1 mb-2">
				<T id="hotte.rule-domain.none" data={{ minutes: ago }} />
			</div>
		);
	}
	return (
		<div className={`form-hint mt-n1 mb-2${entry.error ? " text-warning" : ""}`}>
			<T
				id={entry.error ? "hotte.rule-domain.stale" : "hotte.rule-domain.ok"}
				data={{ addresses: entry.addresses.join(", "), minutes: ago }}
			/>
		</div>
	);
}
