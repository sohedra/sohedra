// The part contract, on every part of Select that renders a box.
import { Select } from "../../../src/index.js";
import { describeConformance, type ConformanceSetup } from "../../conformance/conformance-part.js";
import SelectWrapper from "./fixtures/select-wrapper.svelte";

/** A part of an open select, in the part `place` names, with the state it shows while open. */
function inSelect(
	part: unknown,
	place: string,
	hasState = true,
): ConformanceSetup<{ open: boolean }> {
	return {
		part,
		wrapper: SelectWrapper,
		state: { on: { in: place, defaultOpen: true }, isOn: ({ open }) => !hasState || open },
	};
}

describeConformance("Select.Label", inSelect(Select.Label, "root", false));
describeConformance("Select.Trigger", inSelect(Select.Trigger, "root"));
describeConformance("Select.Icon", { ...inSelect(Select.Icon, "root"), isText: true });
describeConformance("Select.Portal", inSelect(Select.Portal, "root", false));
describeConformance("Select.Backdrop", inSelect(Select.Backdrop, "portal"));
describeConformance("Select.Item", {
	part: Select.Item,
	wrapper: SelectWrapper,
	props: { value: "one" },
	state: {
		on: { in: "root", value: "one" },
		isOn: ({ selected }: { selected: boolean }) => selected,
	},
});
describeConformance("Select.ItemText", {
	...inSelect(Select.ItemText, "item", false),
	isText: true,
});
describeConformance("Select.ItemIndicator", {
	part: Select.ItemIndicator,
	wrapper: SelectWrapper,
	state: { on: { in: "item", value: "one" }, isOn: () => true },
});
describeConformance("Select.Group", inSelect(Select.Group, "root", false));
describeConformance("Select.GroupLabel", inSelect(Select.GroupLabel, "root", false));
