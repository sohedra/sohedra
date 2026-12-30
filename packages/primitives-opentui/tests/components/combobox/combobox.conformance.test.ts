import { Combobox } from "../../../src/index.js";
import { describeConformance, type ConformanceSetup } from "../../conformance/conformance-part.js";
import ComboboxWrapper from "./fixtures/combobox-wrapper.svelte";

/** A part of an open combobox, in the part `place` names, with the state it shows while open. */
function inCombobox(
	part: unknown,
	place: string,
	hasState = true,
): ConformanceSetup<{ open: boolean }> {
	return {
		part,
		wrapper: ComboboxWrapper,
		state: { on: { in: place, defaultOpen: true }, isOn: ({ open }) => !hasState || open },
	};
}

describeConformance("Combobox.Label", inCombobox(Combobox.Label, "root", false));
describeConformance("Combobox.InputGroup", inCombobox(Combobox.InputGroup, "root"));
describeConformance("Combobox.Input", { ...inCombobox(Combobox.Input, "root"), isInput: true });
describeConformance("Combobox.Trigger", {
	...inCombobox(Combobox.Trigger, "root"),
	pressable: true,
});
describeConformance("Combobox.Clear", {
	part: Combobox.Clear,
	wrapper: ComboboxWrapper,
	state: {
		on: { in: "root", defaultValue: "one" },
		isOn: ({ visible }: { visible: boolean }) => visible,
	},
});
describeConformance("Combobox.Icon", { ...inCombobox(Combobox.Icon, "root", false), isText: true });
describeConformance("Combobox.Portal", inCombobox(Combobox.Portal, "root", false));
describeConformance("Combobox.Backdrop", inCombobox(Combobox.Backdrop, "portal"));
describeConformance("Combobox.Positioner", inCombobox(Combobox.Positioner, "portal"));
describeConformance("Combobox.Popup", inCombobox(Combobox.Popup, "positioner"));
describeConformance("Combobox.Arrow", inCombobox(Combobox.Arrow, "popup"));
describeConformance("Combobox.List", inCombobox(Combobox.List, "root", false));
describeConformance("Combobox.Separator", inCombobox(Combobox.Separator, "root", false));
describeConformance("Combobox.Empty", inCombobox(Combobox.Empty, "root", false));
describeConformance("Combobox.Status", inCombobox(Combobox.Status, "root", false));
describeConformance("Combobox.Item", {
	part: Combobox.Item,
	wrapper: ComboboxWrapper,
	props: { value: "one" },
	state: {
		on: { in: "root", value: "one" },
		isOn: ({ selected }: { selected: boolean }) => selected,
	},
});
describeConformance("Combobox.ItemIndicator", {
	part: Combobox.ItemIndicator,
	wrapper: ComboboxWrapper,
	state: { on: { in: "item", value: "one" }, isOn: () => true },
});
describeConformance("Combobox.Group", inCombobox(Combobox.Group, "root", false));
describeConformance("Combobox.GroupLabel", inCombobox(Combobox.GroupLabel, "group", false));
describeConformance("Combobox.Chips", inCombobox(Combobox.Chips, "root", false));
describeConformance("Combobox.Chip", inCombobox(Combobox.Chip, "chips", false));
describeConformance("Combobox.ChipRemove", inCombobox(Combobox.ChipRemove, "chip", false));
describeConformance("Combobox.Row", inCombobox(Combobox.Row, "root", false));
