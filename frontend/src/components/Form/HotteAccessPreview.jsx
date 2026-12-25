import { useFormikContext } from "formik";
import { useState } from "react";
import { intl, T } from "src/locale";
import { previewAccess, testVisitor } from "src/modules/hotteAccessPreview";

// Hotte: shows below the assigned access lists who gets through with this combination.
const RECIPES = ["country", "own", "password", "password-country"];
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
	const [testIp, setTestIp] = useState("");
	const [testCountry, setTestCountry] = useState("DE");
	const suspended = new Set(suspendName ? (values[suspendName] ?? []) : []);
	const active = acls.filter((acl) => acl.npmplusEnabled !== false && !suspended.has(acl.id));
	if (!active.length) return null;
	const { merged, rows, hints } = previewAccess(active);
	const testResult = testIp ? testVisitor(merged, testIp.trim(), testCountry.trim()) : null;

	return (
		<div className="card card-sm mb-3">
			<div className="card-body">
				<div className="fw-bold mb-2">
					<T id="hotte.access-preview.title" />
				</div>
				<table className="table table-sm table-borderless mb-2">
					<tbody>
						{rows.map((row) => (
							<tr key={`${row.key}-${row.ip}`}>
								<td className="ps-0">
									<T
										id={`hotte.access-preview.visitor.${row.key}`}
										data={{
											ip: row.ip,
											country: (row.countries ?? [row.country]).map(countryName).join(", "),
										}}
									/>
									{row.list ? <span className="text-secondary ms-2">· {row.list}</span> : null}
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
				<div className="row g-2 align-items-center mb-2">
					<div className="col-auto">
						<T id="hotte.access-preview.test" />
					</div>
					<div className="col">
						<input
							type="text"
							className="form-control form-control-sm"
							placeholder="203.0.113.10"
							aria-label={intl.formatMessage({ id: "hotte.access-preview.test.ip" })}
							value={testIp}
							onChange={(e) => setTestIp(e.target.value)}
						/>
					</div>
					<div className="col-3">
						<input
							type="text"
							className="form-control form-control-sm"
							maxLength={2}
							placeholder="DE"
							aria-label={intl.formatMessage({ id: "hotte.access-preview.test.country" })}
							value={testCountry}
							onChange={(e) => setTestCountry(e.target.value.toUpperCase())}
						/>
					</div>
					<div className="col-auto" style={{ minWidth: "9rem", textAlign: "end" }}>
						{testIp ? (
							testResult ? (
								<span className={`badge ${BADGE[testResult]}`}>
									<T id={`hotte.access-preview.result.${testResult}`} />
								</span>
							) : (
								<span className="text-secondary small">
									<T id="hotte.access-preview.test.invalid" />
								</span>
							)
						) : null}
					</div>
				</div>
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
				<details className="small mt-2">
					<summary className="cursor-pointer">
						<T id="hotte.access-preview.recipes" />
					</summary>
					<table className="table table-sm mt-2 mb-1">
						<thead>
							<tr>
								<th className="ps-0">
									<T id="hotte.access-preview.recipes.goal" />
								</th>
								<th>
									<T id="hotte.access-preview.recipes.lists" />
								</th>
							</tr>
						</thead>
						<tbody>
							{RECIPES.map((key) => (
								<tr key={key}>
									<td className="ps-0">
										<T id={`hotte.access-preview.recipe.${key}.goal`} />
									</td>
									<td>
										<T id={`hotte.access-preview.recipe.${key}.lists`} />
									</td>
								</tr>
							))}
						</tbody>
					</table>
					<div className="text-secondary">
						<T id="hotte.access-preview.recipes.note" />
					</div>
				</details>
			</div>
		</div>
	);
}
