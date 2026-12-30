// The part contract, on every part of Popover that renders a box.
import { Popover } from "../../../src/index.js";
import { describeConformance, type ConformanceSetup } from "../../conformance/conformance-part.js";
import PopoverWrapper from "./fixtures/popover-wrapper.svelte";

/** A part of an open popover, in the part `place` names, with the state it shows while open. */
function inPopover(
	part: unknown,
	place: string,
	isOn: (state: { open: boolean }) => boolean = ({ open }) => open,
): ConformanceSetup<{ open: boolean }> {
	return {
		part,
		wrapper: PopoverWrapper,
		state: { on: { in: place, defaultOpen: true }, isOn },
	};
}
/** For a part with no state that says the popover is open. */
const always = () => true;

describeConformance("Popover.Trigger", {
	...inPopover(Popover.Trigger, "root"),
	pressable: true,
});
describeConformance("Popover.Backdrop", inPopover(Popover.Backdrop, "portal"));
describeConformance("Popover.Positioner", inPopover(Popover.Positioner, "portal"));
describeConformance("Popover.Popup", inPopover(Popover.Popup, "positioner"));
describeConformance("Popover.Arrow", inPopover(Popover.Arrow, "popup"));
describeConformance("Popover.Portal", inPopover(Popover.Portal, "root", always));
describeConformance("Popover.Title", inPopover(Popover.Title, "popup", always));
describeConformance("Popover.Description", inPopover(Popover.Description, "popup", always));
describeConformance("Popover.Close", inPopover(Popover.Close, "popup", always));
describeConformance("Popover.Viewport", inPopover(Popover.Viewport, "popup", always));
