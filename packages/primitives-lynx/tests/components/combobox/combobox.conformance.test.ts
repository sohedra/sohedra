// The part contract, on every part of Combobox that renders an element.
import { describeConformance, type ConformanceSetup } from "../../conformance/conformance-part.js";

/** A part of an open combobox, in the part `place` names, with the state it shows while open. */
function inCombobox(place: string, className?: string): ConformanceSetup<{ open: boolean }> {
	return {
		wrapper: "combobox",
		state: {
			on: { in: place, defaultOpen: true },
			isOn: ({ open }) => className === undefined || open,
			className,
		},
	};
}

describeConformance("Combobox.Label", inCombobox("root"));
describeConformance("Combobox.Input", { ...inCombobox("root", "ui-popup-open"), tag: "input" });
describeConformance("Combobox.InputGroup", inCombobox("root", "ui-popup-open"));
describeConformance("Combobox.Trigger", {
	...inCombobox("root", "ui-popup-open"),
	readPress: (part) => part.text,
});
describeConformance("Combobox.Clear", {
	wrapper: "combobox",
	props: { keepMounted: true },
	state: {
		on: { in: "root", value: "one" },
		isOn: ({ visible }: { visible: boolean }) => visible,
		className: "ui-visible",
	},
});
describeConformance("Combobox.Icon", { ...inCombobox("root"), tag: "text" });
describeConformance("Combobox.Portal", inCombobox("root"));
describeConformance("Combobox.Backdrop", inCombobox("portal", "ui-open"));
describeConformance("Combobox.Popup", inCombobox("positioner", "ui-open"));
describeConformance("Combobox.Arrow", inCombobox("positioner", "ui-open"));
describeConformance("Combobox.List", { ...inCombobox("root"), tag: "scroll-view" });
describeConformance("Combobox.Empty", inCombobox("root"));
describeConformance("Combobox.Status", inCombobox("root"));
describeConformance("Combobox.Item", {
	wrapper: "combobox",
	props: { value: "one" },
	state: {
		on: { in: "root", value: "one" },
		isOn: ({ selected }: { selected: boolean }) => selected,
		className: "ui-selected",
	},
});
describeConformance("Combobox.ItemIndicator", {
	wrapper: "combobox",
	state: { on: { in: "item", value: "one" }, isOn: () => true },
});
describeConformance("Combobox.Group", inCombobox("root"));
describeConformance("Combobox.GroupLabel", inCombobox("group"));
describeConformance("Combobox.Chips", inCombobox("root"));
describeConformance("Combobox.Chip", inCombobox("chips"));
describeConformance("Combobox.ChipRemove", inCombobox("chip"));
describeConformance("Combobox.Row", inCombobox("root"));
