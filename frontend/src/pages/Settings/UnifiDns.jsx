import cn from "clsx";
import { Field, Form, Formik } from "formik";
import { useState } from "react";
import { Alert, Button, Loading } from "src/components";
import { useSetUnifiDnsConfig, useUnifiDnsConfig, useUnifiDnsStatus } from "src/hooks";
import { intl, T } from "src/locale";
import { showObjectSuccess } from "src/notifications";
import HotteDnsProviderField from "./HotteDnsProviderField";
import UnifiDnsStatus from "./UnifiDnsStatus";

const textField = (name, placeholder, help, props = {}) => (
	<Field name={name}>
		{({ field }) => (
			<div className="mb-3">
				<label className="form-label" htmlFor={name}>
					<T id={`settings.unifi-dns.${name}`} />
				</label>
				<input
					id={name}
					type="text"
					autoComplete="off"
					className="form-control"
					placeholder={placeholder}
					{...props}
					{...field}
				/>
				{help ? (
					<div className="form-hint">
						<T id={help} />
					</div>
				) : null}
			</div>
		)}
	</Field>
);

export default function UnifiDns() {
	const { data, isPending, error } = useUnifiDnsConfig();
	const { mutate: setConfig } = useSetUnifiDnsConfig();
	const { data: status } = useUnifiDnsStatus();
	const [errorMsg, setErrorMsg] = useState(null);
	const [isSubmitting, setIsSubmitting] = useState(false);

	const onSubmit = (values, { setSubmitting, setFieldValue }) => {
		if (isSubmitting) return;
		setIsSubmitting(true);
		setErrorMsg(null);

		setConfig(
			{
				enabled: values.enabled,
				provider: values.provider,
				username: values.username.trim(),
				url: values.url.trim(),
				// empty keeps the stored key
				apiKey: values.apiKey,
				siteId: values.siteId.trim(),
				defaultTarget: values.defaultTarget.trim(),
				verifyTls: values.verifyTls,
				tlsFingerprint: values.tlsFingerprint.trim(),
				ttl: Number.parseInt(values.ttl, 10) || 0,
			},
			{
				onError: (err) => setErrorMsg(err.message),
				onSuccess: () => {
					setFieldValue("apiKey", "");
					showObjectSuccess("setting", "saved");
				},
				onSettled: () => {
					setIsSubmitting(false);
					setSubmitting(false);
				},
			},
		);
	};

	if (error) {
		return (
			<div className="card-body">
				<Alert variant="danger">{error.message}</Alert>
			</div>
		);
	}

	if (isPending) {
		return (
			<div className="card-body">
				<Loading noLogo />
			</div>
		);
	}

	return (
		<Formik
			initialValues={{
				enabled: data?.enabled ?? false,
				provider: data?.provider ?? "unifi",
				username: data?.username ?? "",
				url: data?.url ?? "",
				apiKey: "",
				siteId: data?.siteId ?? "",
				defaultTarget: data?.defaultTarget ?? "",
				verifyTls: data?.verifyTls ?? false,
				tlsFingerprint: data?.tlsFingerprint ?? "",
				ttl: data?.ttl || "",
			}}
			onSubmit={onSubmit}
		>
			{({ values, setFieldValue }) => (
				<Form>
					<div className="card-body">
						{Boolean(errorMsg) && (
							<Alert variant="danger" onClose={() => setErrorMsg(null)}>
								{errorMsg}
							</Alert>
						)}
						<p className="text-secondary">
							<T id="settings.unifi-dns.description" />
						</p>
						<Field name="enabled" type="checkbox">
							{({ field }) => (
								<label className="row cursor-pointer mb-3" htmlFor="enabled">
									<span className="col">
										<T id="settings.unifi-dns.enabled" />
									</span>
									<span className="col-auto">
										<span className="form-check form-check-single form-switch">
											<input
												{...field}
												id="enabled"
												type="checkbox"
												className={cn("form-check-input", { "bg-lime": field.checked })}
											/>
										</span>
									</span>
								</label>
							)}
						</Field>
						<HotteDnsProviderField />
						{textField("url", "https://192.168.1.1", `settings.unifi-dns.url.help.${values.provider}`, {
							pattern: "https?://\\S+",
						})}
						{values.provider === "adguard" ? textField("username", "admin", null) : null}
						{textField(
							"apiKey",
							data?.apiKeySet ? intl.formatMessage({ id: "settings.unifi-dns.apiKey.set" }) : "",
							values.provider === "unifi"
								? "settings.unifi-dns.apiKey.help"
								: `settings.unifi-dns.apiKey.help.${values.provider}`,
							{ type: "password", autoComplete: "new-password" },
						)}
						{values.provider === "unifi"
							? textField("siteId", "default", "settings.unifi-dns.siteId.help")
							: null}
						{textField("defaultTarget", "192.168.1.5", "settings.unifi-dns.defaultTarget.help")}
						{values.provider === "adguard"
							? null
							: textField(
									"ttl",
									intl.formatMessage({ id: "settings.unifi-dns.ttl.auto" }),
									"settings.unifi-dns.ttl.help",
									{
										type: "number",
										min: 0,
										max: 86400,
									},
								)}
						<Field name="verifyTls" type="checkbox">
							{({ field }) => (
								<label className="row cursor-pointer mb-3" htmlFor="verifyTls">
									<span className="col">
										<T id="settings.unifi-dns.verifyTls" />
									</span>
									<span className="col-auto">
										<span className="form-check form-check-single form-switch">
											<input
												{...field}
												id="verifyTls"
												type="checkbox"
												className={cn("form-check-input", { "bg-lime": field.checked })}
											/>
										</span>
									</span>
								</label>
							)}
						</Field>
						{values.verifyTls
							? null
							: textField("tlsFingerprint", "AB:CD:…", "settings.unifi-dns.tlsFingerprint.help", {
									pattern: "[0-9a-fA-F:\\s]*",
								})}
						{!values.verifyTls && !values.tlsFingerprint.trim() ? (
							<Alert variant="warning">
								<T id="settings.unifi-dns.tlsFingerprint.warning" />
								{status?.tlsFingerprintSeen ? (
									<div className="mt-2">
										<code className="text-break">{status.tlsFingerprintSeen}</code>{" "}
										<Button
											size="sm"
											onClick={() => setFieldValue("tlsFingerprint", status.tlsFingerprintSeen)}
										>
											<T id="settings.unifi-dns.tlsFingerprint.use" />
										</Button>
									</div>
								) : null}
							</Alert>
						) : null}
						<UnifiDnsStatus gatewayUrl={data?.url ?? ""} />
					</div>
					<div className="card-footer bg-transparent mt-auto">
						<div className="btn-list justify-content-end">
							<Button
								type="submit"
								color="teal"
								className="ms-auto"
								isLoading={isSubmitting}
								disabled={isSubmitting}
							>
								<T id="save" />
							</Button>
						</div>
					</div>
				</Form>
			)}
		</Formik>
	);
}
