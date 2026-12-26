// The part contract, on every part of Popover that renders an element.
import { describeConformance, type ConformanceSetup } from "../../conformance/conformance-part.js";

/** A part of an open popover, in the part `place` names, with the state it shows while open. */
function inPopover(
	place: string,
	isOn: ((state: { open: boolean }) => boolean) | null = ({ open }) => open,
	className: string | undefined = isOn ? "ui-open" : undefined,
): ConformanceSetup<{ open: boolean }> {
	const on = { in: place, defaultOpen: true };
	return { wrapper: "popover", state: { on, isOn: isOn ?? (() => true), className } };
}

describeConformance("Popover.Trigger", {
	...inPopover("root", ({ open }) => open, "ui-popup-open"),
	readPress: (part) => part.text,
});
describeConformance("Popover.Backdrop", inPopover("portal"));
describeConformance("Popover.Positioner", inPopover("portal"));
describeConformance("Popover.Popup", inPopover("positioner"));
describeConformance("Popover.Arrow", inPopover("popup"));
// These have no state that says the popover is open.
describeConformance("Popover.Portal", inPopover("root", null));
describeConformance("Popover.Title", inPopover("popup", null));
describeConformance("Popover.Description", inPopover("popup", null));
describeConformance("Popover.Close", inPopover("popup", null));
describeConformance("Popover.Viewport", inPopover("popup", null));
