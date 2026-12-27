// The part contract, on every part of Select that renders an element.
import { describeConformance, type ConformanceSetup } from "../../conformance/conformance-part.js";

/** A part of an open select, in the part `place` names, with the state it shows while open. */
function inSelect(place: string, className?: string): ConformanceSetup<{ open: boolean }> {
	return {
		wrapper: "select",
		state: {
			on: { in: place, defaultOpen: true },
			isOn: ({ open }) => className === undefined || open,
			className,
		},
	};
}
/** A part that shows the selected value, or that there is one. */
const inValue: ConformanceSetup<{ selected: boolean }> = {
	wrapper: "select",
	state: {
		on: { in: "root", value: "one" },
		isOn: ({ selected }) => selected,
		className: "ui-selected",
	},
};

describeConformance("Select.Label", inSelect("root"));
describeConformance("Select.Trigger", {
	...inSelect("root", "ui-popup-open"),
	readPress: (part) => part.text,
});
describeConformance("Select.Icon", { ...inSelect("root", "ui-popup-open"), tag: "text" });
describeConformance("Select.Portal", inSelect("root"));
describeConformance("Select.Backdrop", inSelect("portal", "ui-open"));
describeConformance("Select.Popup", inSelect("positioner", "ui-open"));
describeConformance("Select.Arrow", inSelect("positioner", "ui-open"));
describeConformance("Select.List", { ...inSelect("positioner"), tag: "scroll-view" });
describeConformance("Select.Item", { ...inValue, props: { value: "one" } });
describeConformance("Select.ItemText", { ...inSelect("item"), tag: "text" });
describeConformance("Select.ItemIndicator", {
	wrapper: "select",
	state: { on: { in: "item", value: "one" }, isOn: () => true },
});
describeConformance("Select.Group", inSelect("root"));
describeConformance("Select.GroupLabel", inSelect("root"));
