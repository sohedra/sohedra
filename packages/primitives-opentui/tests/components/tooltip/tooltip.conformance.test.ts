// The part contract, on every part of Tooltip that renders a box.
import { Tooltip } from "../../../src/index.js";
import { describeConformance, type ConformanceSetup } from "../../conformance/conformance-part.js";
import TooltipWrapper from "./fixtures/tooltip-wrapper.svelte";

/** A part of an open tooltip, in the part `place` names, with the state it shows while open. */
function inTooltip(
	part: unknown,
	place: string,
	isOn: (state: { open: boolean }) => boolean = ({ open }) => open,
): ConformanceSetup<{ open: boolean }> {
	return {
		part,
		wrapper: TooltipWrapper,
		state: { on: { in: place, defaultOpen: true }, isOn },
	};
}
/** For a part with no state that says the tooltip is open. */
const always = () => true;

describeConformance("Tooltip.Trigger", {
	...inTooltip(Tooltip.Trigger, "root"),
});
describeConformance("Tooltip.Positioner", inTooltip(Tooltip.Positioner, "portal"));
describeConformance("Tooltip.Popup", inTooltip(Tooltip.Popup, "positioner"));
describeConformance("Tooltip.Arrow", inTooltip(Tooltip.Arrow, "popup"));
describeConformance("Tooltip.Portal", inTooltip(Tooltip.Portal, "root", always));
describeConformance("Tooltip.Viewport", inTooltip(Tooltip.Viewport, "popup", always));
