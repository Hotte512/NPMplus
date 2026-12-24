import { IconInfoCircle, IconPencil, IconPlayerPause, IconPlayerPlay } from "@tabler/icons-react";
import { useFormikContext } from "formik";
import { HottePopover } from "src/components/HottePopover";
import { intl, T } from "src/locale";
import { showAccessListModal } from "src/modals";

// Details of an assigned access list (rules, users, countries, options, notes) and, on proxy hosts,
// a switch to suspend the list for this host only. Shown next to each selected list in AccessFields.
function AccessListDetails({ acl }) {
	const rules = (acl.clients ?? []).filter(({ address }) => address);
	const users = (acl.items ?? []).map(({ username }) => username).filter(Boolean);
	const countries = acl.npmplusGeoCountries ?? [];

	return (
		<div className="small" style={{ maxWidth: "22rem" }}>
			<div className="fw-bold mb-1">{acl.name}</div>
			{acl.npmplusEnabled === false ? (
				<div className="text-orange mb-1">
					<T id="access-list.switched-off.hint" />
				</div>
			) : null}
			{rules.length > 0 ? (
				<div className="mb-1">
					<div className="text-secondary">
						<T id="access-list.details.rules" />
					</div>
					{rules.map((rule) => (
						<div key={`${rule.directive}-${rule.address}`} className="font-monospace">
							{rule.directive} {rule.address}
						</div>
					))}
				</div>
			) : null}
			{users.length > 0 ? (
				<div className="mb-1">
					<span className="text-secondary">
						<T id="access-list.details.users" />:
					</span>{" "}
					{users.join(", ")}
				</div>
			) : null}
			{countries.length > 0 ? (
				<div className="mb-1">
					<span className="text-secondary">
						<T
							id={
								acl.npmplusGeoMode === "allow"
									? "access-list.details.geo-allow"
									: "access-list.details.geo-deny"
							}
						/>
						:
					</span>{" "}
					{countries.join(", ")}
				</div>
			) : null}
			<div className="text-secondary">
				{acl.satisfyAny ? <T id="access-list.satisfy-any" /> : null}
				{acl.satisfyAny && acl.passAuth ? " · " : null}
				{acl.passAuth ? <T id="access-list.pass-auth" /> : null}
			</div>
			{acl.npmplusNotes?.trim() ? (
				<div className="mt-1 border-top pt-1" style={{ whiteSpace: "pre-wrap" }}>
					{acl.npmplusNotes.trim()}
				</div>
			) : null}
		</div>
	);
}

export function AccessListRowExtras({ id, acl, suspendName, disabled }) {
	const { values, setFieldValue } = useFormikContext();
	const suspended = suspendName ? (values[suspendName] ?? []) : [];
	const isSuspended = suspended.includes(id);
	const detailsLabel = intl.formatMessage({ id: "access-list.details" });

	const toggleSuspended = () =>
		setFieldValue(suspendName, isSuspended ? suspended.filter((other) => other !== id) : [...suspended, id]);

	return (
		<>
			{acl ? (
				<HottePopover placement="bottom" content={<AccessListDetails acl={acl} />}>
					<button type="button" className="btn mb-1 ms-1" aria-label={detailsLabel}>
						<IconInfoCircle size={16} />
					</button>
				</HottePopover>
			) : null}
			{acl ? (
				<button
					type="button"
					className="btn mb-1 ms-1"
					title={intl.formatMessage({ id: "access-list.edit-list" })}
					onClick={() => showAccessListModal(id)}
				>
					<IconPencil size={16} />
				</button>
			) : null}
			{suspendName ? (
				<button
					type="button"
					className={`btn mb-1 ms-1 ${isSuspended ? "btn-orange" : ""}`}
					title={intl.formatMessage({ id: isSuspended ? "access-list.resume" : "access-list.suspend" })}
					disabled={disabled}
					onClick={toggleSuspended}
				>
					{isSuspended ? <IconPlayerPlay size={16} /> : <IconPlayerPause size={16} />}
				</button>
			) : null}
			{isSuspended || acl?.npmplusEnabled === false ? (
				<span className="badge bg-orange-lt mb-1 ms-1 align-self-center">
					<T id={isSuspended ? "access-list.suspended" : "access-list.switched-off"} />
				</span>
			) : null}
		</>
	);
}
