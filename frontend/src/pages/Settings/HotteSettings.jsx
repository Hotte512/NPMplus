import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import cn from "clsx";
import { getHotteSettings, updateHotteSettings } from "src/api/backend";
import { Alert, Loading } from "src/components";
import { T } from "src/locale";
import { showObjectSuccess } from "src/notifications";

// Hotte: anonymous usage ping (on by default), see docs/features.md
export default function HotteSettings() {
	const queryClient = useQueryClient();
	const { data, isPending, error } = useQuery({ queryKey: ["hotte-settings"], queryFn: getHotteSettings });
	const { mutate, error: saveError } = useMutation({
		mutationFn: updateHotteSettings,
		onSuccess: (result) => {
			queryClient.setQueryData(["hotte-settings"], result);
			showObjectSuccess("setting", "saved");
		},
	});

	if (isPending) {
		return (
			<div className="card-body">
				<Loading noLogo />
			</div>
		);
	}
	if (error || saveError) {
		return (
			<div className="card-body">
				<Alert variant="danger">{(error ?? saveError).message}</Alert>
			</div>
		);
	}

	const forced = data.usagePingForcedOff;
	const on = data.usagePing && !forced;
	return (
		<div className="card-body">
			<h3 className="card-title">
				<T id="hotte.usage-ping" />
			</h3>
			<label className="row cursor-pointer mb-3" htmlFor="usagePing">
				<span className="col">
					<T id="hotte.usage-ping.switch" />
				</span>
				<span className="col-auto">
					<span className="form-check form-check-single form-switch">
						<input
							id="usagePing"
							type="checkbox"
							className={cn("form-check-input", { "bg-lime": on })}
							checked={on}
							disabled={forced}
							onChange={(e) => mutate({ usagePing: e.target.checked })}
						/>
					</span>
				</span>
			</label>
			{forced ? (
				<Alert variant="info">
					<T id="hotte.usage-ping.forced" />
				</Alert>
			) : null}
			<p className="text-secondary">
				<T id="hotte.usage-ping.info" />
			</p>
			<p className="text-secondary small mb-1">
				<T id="hotte.usage-ping.url" /> <code className="text-break">{data.usagePingUrl}</code>
			</p>
			<p className="text-secondary small">
				<T id="hotte.usage-ping.last" />{" "}
				{data.usagePingLast ? new Date(data.usagePingLast).toLocaleString() : <T id="hotte.usage-ping.never" />}
			</p>
		</div>
	);
}
