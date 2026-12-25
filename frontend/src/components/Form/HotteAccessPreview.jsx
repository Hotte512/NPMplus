import { useFormikContext } from "formik";
import { intl, T } from "src/locale";
import { previewAccess } from "src/modules/hotteAccessPreview";

// Hotte: shows below the assigned access lists who gets through with this combination.
const BADGE = { open: "bg-green-lt", password: "bg-yellow-lt", ip: "bg-red-lt", geo: "bg-red-lt" };

const countryName = (code) => {
	try {
		return new Intl.DisplayNames([intl.locale], { type: "region" }).of(code) ?? code;
	} catch {
		return code;
	}
};

export function HotteAccessPreview({ acls, suspendName }) {
	const { values } = useFormikContext();
	const suspended = new Set(suspendName ? (values[suspendName] ?? []) : []);
	const active = acls.filter((acl) => acl.npmplusEnabled !== false && !suspended.has(acl.id));
	if (!active.length) return null;
	const { merged, rows, hints } = previewAccess(active);

	return (
		<div className="card card-sm mb-3">
			<div className="card-body">
				<div className="fw-bold mb-2">
					<T id="hotte.access-preview.title" />
				</div>
				<table className="table table-sm table-borderless mb-2">
					<tbody>
						{rows.map((row) => (
							<tr key={row.key}>
								<td className="ps-0">
									<T
										id={`hotte.access-preview.visitor.${row.key}`}
										data={{
											ip: row.ip,
											country: (row.countries ?? [row.country]).map(countryName).join(", "),
										}}
									/>
								</td>
								<td className="text-end pe-0">
									<span className={`badge ${BADGE[row.result]}`}>
										<T id={`hotte.access-preview.result.${row.result}`} />
									</span>
								</td>
							</tr>
						))}
					</tbody>
				</table>
				<div className="text-secondary small">
					<T
						id="hotte.access-preview.first"
						data={{ name: merged.first?.name ?? "", any: merged.satisfyAny ? "yes" : "no" }}
					/>
				</div>
				{hints.map((hint) => (
					<div key={hint} className="text-warning small mt-1">
						<T id={`hotte.access-preview.hint.${hint}`} />
					</div>
				))}
			</div>
		</div>
	);
}
