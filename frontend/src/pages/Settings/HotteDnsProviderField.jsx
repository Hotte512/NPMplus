import { Field } from "formik";
import { T } from "src/locale";

// Hotte: which DNS server gets the local records (UniFi gateway, Pi-hole v6, AdGuard Home)
export default function HotteDnsProviderField() {
	return (
		<Field name="provider">
			{({ field }) => (
				<div className="mb-3">
					<label className="form-label" htmlFor="provider">
						<T id="settings.unifi-dns.provider" />
					</label>
					<select id="provider" className="form-select" {...field}>
						<option value="unifi">UniFi</option>
						<option value="pihole">Pi-hole (v6)</option>
						<option value="adguard">AdGuard Home</option>
					</select>
				</div>
			)}
		</Field>
	);
}
