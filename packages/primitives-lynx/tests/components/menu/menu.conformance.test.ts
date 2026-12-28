import { describeConformance, type ConformanceSetup } from "../../conformance/conformance-part.js";

/** A part of an open menu, in the part `place` names, with the state it shows while open. */
function inMenu(place: string, hasState = true): ConformanceSetup<{ open: boolean }> {
	return {
		wrapper: "menu",
		state: {
			on: { in: place, defaultOpen: true },
			isOn: ({ open }) => !hasState || open,
			className: hasState ? "ui-open" : undefined,
		},
	};
}

describeConformance("Menu.Trigger", {
	...inMenu("root"),
	state: { ...inMenu("root").state!, className: "ui-popup-open" },
	readPress: (part) => part.text,
});
describeConformance("Menu.Portal", inMenu("root", false));
describeConformance("Menu.Backdrop", inMenu("portal"));
describeConformance("Menu.Positioner", inMenu("portal"));
describeConformance("Menu.Popup", inMenu("positioner"));
describeConformance("Menu.Arrow", inMenu("positioner"));
describeConformance("Menu.Viewport", inMenu("popup", false));
describeConformance("Menu.List", { ...inMenu("popup", false), tag: "scroll-view" });
describeConformance("Menu.Item", inMenu("popup", false));
describeConformance("Menu.Group", inMenu("popup", false));
describeConformance("Menu.GroupLabel", inMenu("popup", false));
describeConformance("Menu.RadioGroup", inMenu("root", false));

/** A checkable item, or a part of one, with the state it shows while it is ticked. */
const ticked = (place: string): ConformanceSetup<{ checked: boolean }> => ({
	wrapper: "menu-checked",
	state: {
		on: { in: place, isOn: true },
		isOn: ({ checked }) => checked,
		className: "ui-checked",
	},
});

describeConformance("Menu.CheckboxItem", { ...ticked("group"), props: { checked: true } });
describeConformance("Menu.CheckboxItemIndicator", ticked("checkbox"));
describeConformance("Menu.RadioItem", { ...ticked("group"), props: { value: "one" } });
describeConformance("Menu.RadioItemIndicator", ticked("radio"));
describeConformance("Menu.SubmenuTrigger", {
	wrapper: "menu-checked",
	state: {
		on: { in: "submenu", isOn: true },
		isOn: ({ open }: { open: boolean }) => open,
		className: "ui-popup-open",
	},
});

/** A part of the popup of an open menu whose query nothing matches, beside its input. */
const inFilter = { wrapper: "menu", state: { on: { in: "filter", defaultOpen: true } } } as const;
describeConformance("Menu.Input", {
	...inFilter,
	tag: "input",
	state: { on: { in: "filter", defaultOpen: true, isInput: true }, isOn: () => true },
});
describeConformance<{ disabled: boolean }>("Menu.Clear", {
	...inFilter,
	state: { ...inFilter.state, isOn: ({ disabled }) => !disabled },
});
describeConformance("Menu.Empty", {
	...inFilter,
	state: { ...inFilter.state, isOn: () => true },
});
