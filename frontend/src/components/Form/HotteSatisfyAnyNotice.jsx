import { IconAlertTriangle } from "@tabler/icons-react";
import { useFormikContext } from "formik";
import { useAccessLists } from "src/hooks";
import { T } from "src/locale";

// Hotte: Satisfy Any is a setting of the list, so changing it affects every host using the list.
// Shown in the access list dialog as soon as the switch differs from the saved value.
const SHOWN = 5;

export function HotteSatisfyAnyNotice({ id, saved }) {
	const { values } = useFormikContext();
	const { data } = useAccessLists();
	if (!id || id === "new" || Boolean(values.satisfyAny) === Boolean(saved)) return null;
	const usage = data?.find((acl) => acl.id === id)?.npmplusUsage ?? [];
	if (usage.length === 0) return null;
	const label = (item) => `${item.domainNames.join(", ")}${item.locationPath ? ` ${item.locationPath}` : ""}`;

	return (
		<div className="text-warning small mt-1 mb-2">
			<IconAlertTriangle size={16} className="me-1" />
			<T id="hotte.satisfy-any.affects" data={{ count: usage.length }} />
			<ul className="mb-1 mt-1">
				{usage.slice(0, SHOWN).map((item) => (
					<li key={`${item.proxyHostId} ${item.locationPath}`}>{label(item)}</li>
				))}
				{usage.length > SHOWN ? (
					<li>
						<T id="access-list.used-by-more" data={{ count: usage.length - SHOWN }} />
					</li>
				) : null}
			</ul>
			<T id="hotte.satisfy-any.affects.hint" />
		</div>
	);
}
