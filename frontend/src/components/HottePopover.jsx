import { Popper } from "@tabler/core";
import cn from "clsx";
import { cloneElement, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

// Popover that opens on hover and focus like the upstream Popover, and also stays open after a
// click or tap (for touch screens) until a click elsewhere or Escape.
export function HottePopover({ placement = "auto", content, className, children }) {
	const reference = useRef(null);
	const popoverRef = useRef(null);
	const [hover, setHover] = useState(false);
	const [pinned, setPinned] = useState(false);

	useEffect(() => {
		if (!pinned) return;
		const onPointerDown = (e) => {
			if (reference.current?.contains(e.target) || popoverRef.current?.contains(e.target)) return;
			setPinned(false);
		};
		const onKeyDown = (e) => {
			if (e.key === "Escape") setPinned(false);
		};
		document.addEventListener("pointerdown", onPointerDown);
		document.addEventListener("keydown", onKeyDown);
		return () => {
			document.removeEventListener("pointerdown", onPointerDown);
			document.removeEventListener("keydown", onKeyDown);
		};
	}, [pinned]);

	return (
		<>
			{cloneElement(children, {
				ref: reference,
				onMouseEnter: () => setHover(true),
				onMouseLeave: () => setHover(false),
				onFocus: () => setHover(true),
				onBlur: () => setHover(false),
				onClick: (e) => {
					children.props.onClick?.(e);
					setPinned((value) => !value);
				},
			})}
			{(hover || pinned) &&
				createPortal(
					<div
						ref={(popover) => {
							popoverRef.current = popover;
							if (!popover) return;
							const instance = Popper.createPopper(reference.current, popover, {
								placement,
								modifiers: [
									{ name: "offset", options: { offset: [0, 8] } },
									{ name: "arrow", options: { element: ".popover-arrow" } },
									{ name: "preventOverflow", options: { boundary: document.body, padding: 5 } },
								],
							});
							return () => instance.destroy();
						}}
						className="popover bs-popover-auto"
					>
						<div className="popover-arrow" />
						<div className={cn("popover-body", className)}>{content}</div>
					</div>,
					// inside a modal <dialog> (top layer) a popover in <body> would stay hidden behind it
					reference.current?.closest("dialog") ?? document.body,
				)}
		</>
	);
}
