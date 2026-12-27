// The part contract, on every part of Select that renders an element. Select.Value, whose children are given the
// value, is in select.parts.test.ts.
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

/** A part of an open select that filters by `query`. */
function inFilterable(part: unknown, query: string): ConformanceSetup<object> {
	return {
		part,
		wrapper: SelectWrapper,
		state: { on: { in: "popup", defaultOpen: true, filters: true, query }, isOn: () => true },
	};
}

describeConformance("Select.Label", inSelect(Select.Label, "root", false));
describeConformance("Select.Trigger", { ...inSelect(Select.Trigger, "root"), pressable: true });
describeConformance("Select.Icon", { ...inSelect(Select.Icon, "root"), isText: true });
describeConformance("Select.Portal", inSelect(Select.Portal, "root", false));
describeConformance("Select.Backdrop", inSelect(Select.Backdrop, "portal"));
describeConformance("Select.Positioner", inSelect(Select.Positioner, "portal"));
describeConformance("Select.Popup", inSelect(Select.Popup, "positioner"));
describeConformance("Select.Arrow", inSelect(Select.Arrow, "popup"));
describeConformance("Select.List", inSelect(Select.List, "popup", false));
describeConformance("Select.Item", {
	part: Select.Item,
	wrapper: SelectWrapper,
	props: { value: "one" },
	state: {
		on: { in: "popup", defaultOpen: true, multiple: true, defaultValue: ["one"] },
		isOn: ({ selected }: { selected: boolean }) => selected,
	},
	pressable: true,
});
describeConformance("Select.ItemText", {
	...inSelect(Select.ItemText, "item", false),
	isText: true,
});
describeConformance("Select.ItemIndicator", {
	part: Select.ItemIndicator,
	wrapper: SelectWrapper,
	state: {
		on: { in: "item", value: "one" },
		isOn: ({ selected }: { selected: boolean }) => selected,
	},
});
describeConformance("Select.Group", inSelect(Select.Group, "popup", false));
describeConformance("Select.GroupLabel", inSelect(Select.GroupLabel, "group", false));
describeConformance("Select.Separator", {
	part: Select.Separator,
	wrapper: SelectWrapper,
	props: { orientation: "vertical" },
	state: {
		on: { in: "popup", defaultOpen: true },
		isOn: ({ orientation }: { orientation: string }) => orientation === "vertical",
	},
});
describeConformance("Select.Input", { ...inFilterable(Select.Input, ""), isInput: true });
describeConformance("Select.Clear", inFilterable(Select.Clear, "ap"));
describeConformance("Select.Empty", inFilterable(Select.Empty, ""));
