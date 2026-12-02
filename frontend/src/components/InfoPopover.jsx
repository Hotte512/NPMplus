import { IconInfoCircle } from "@tabler/icons-react";
import OverlayTrigger from "react-bootstrap/OverlayTrigger";
import Popover from "react-bootstrap/Popover";
import { intl, T } from "src/locale";

// Small info icon next to an option; opens an explanation on click/tap and
// closes on a click elsewhere. Options sit inside <label> elements, so the
// default action is prevented (it would toggle the switch or focus the select).
export function InfoPopover({ id }) {
	const label = intl.formatMessage({ id: "info.show" });
	const popover = (
		<Popover id={`info-popover-${id}`}>
			<Popover.Body style={{ whiteSpace: "pre-line" }}>
				<T id={id} />
			</Popover.Body>
		</Popover>
	);

	return (
		<OverlayTrigger trigger="click" placement="auto" rootClose overlay={popover}>
			<button
				type="button"
				className="p-0 ms-1 border-0 bg-transparent text-secondary lh-1"
				style={{ verticalAlign: "-0.125em", cursor: "help" }}
				aria-label={label}
				title={label}
				onClick={(e) => e.preventDefault()}
			>
				<IconInfoCircle size={16} />
			</button>
		</OverlayTrigger>
	);
}
