import { IconInfoCircle } from "@tabler/icons-react";
import { HottePopover } from "src/components/HottePopover";
import { intl, T } from "src/locale";

// Small info icon next to an option; shows an explanation on hover and stays open after a click or
// tap until a click elsewhere. Options sit inside <label> elements, so the default action is
// prevented (it would toggle the switch or focus the select).
export function InfoPopover({ id }) {
	const label = intl.formatMessage({ id: "info.show" });

	return (
		<HottePopover
			content={
				<div style={{ whiteSpace: "pre-line" }}>
					<T id={id} />
				</div>
			}
		>
			<button
				type="button"
				className="p-0 ms-1 border-0 bg-transparent text-secondary lh-1"
				style={{ verticalAlign: "-0.125em", cursor: "help" }}
				aria-label={label}
				onClick={(e) => e.preventDefault()}
			>
				<IconInfoCircle size={16} />
			</button>
		</HottePopover>
	);
}
