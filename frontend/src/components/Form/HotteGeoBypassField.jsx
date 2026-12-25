import cn from "clsx";
import { Field } from "formik";
import { T } from "src/locale";

// Hotte: addresses of this list's allow rules skip the country check (npmplus_geo_bypass).
export function HotteGeoBypassField() {
	return (
		<label className="row cursor-pointer mt-3" htmlFor="npmplusGeoBypass">
			<span className="col">
				<T id="hotte.geo-bypass" />
				<div className="text-secondary small">
					<T id="hotte.geo-bypass.info" />
				</div>
			</span>
			<span className="col-auto">
				<Field name="npmplusGeoBypass" type="checkbox">
					{({ field }) => (
						<span className="form-check form-check-single form-switch">
							<input
								{...field}
								id="npmplusGeoBypass"
								className={cn("form-check-input", { "bg-cyan": field.checked })}
								type="checkbox"
							/>
						</span>
					)}
				</Field>
			</span>
		</label>
	);
}
