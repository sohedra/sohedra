import { Menu } from "../../../src/index.js";
import { describeConformance, type ConformanceSetup } from "../../conformance/conformance-part.js";
import MenuCheckedWrapper from "./fixtures/menu-checked-wrapper.svelte";
import MenuWrapper from "./fixtures/menu-wrapper.svelte";

/** A part of an open menu, in the part `place` names, with the state it shows while open. */
function inMenu(
	part: unknown,
	place: string,
	hasState = true,
): ConformanceSetup<{ open: boolean }> {
	return {
		part,
		wrapper: MenuWrapper,
		state: { on: { in: place, defaultOpen: true }, isOn: ({ open }) => !hasState || open },
	};
}

describeConformance("Menu.Trigger", inMenu(Menu.Trigger, "root"));
describeConformance("Menu.Portal", inMenu(Menu.Portal, "root", false));
describeConformance("Menu.Backdrop", inMenu(Menu.Backdrop, "portal"));
describeConformance("Menu.Positioner", inMenu(Menu.Positioner, "portal"));
describeConformance("Menu.Popup", inMenu(Menu.Popup, "positioner"));
describeConformance("Menu.Arrow", inMenu(Menu.Arrow, "popup"));
describeConformance("Menu.List", inMenu(Menu.List, "popup", false));
describeConformance("Menu.Viewport", inMenu(Menu.Viewport, "root", false));
describeConformance("Menu.Item", inMenu(Menu.Item, "root", false));
describeConformance("Menu.Group", inMenu(Menu.Group, "root", false));
describeConformance("Menu.GroupLabel", inMenu(Menu.GroupLabel, "group", false));
describeConformance("Menu.RadioGroup", inMenu(Menu.RadioGroup, "root", false));

/** A part of an open menu that filters by `query`. */
function inFilterable(part: unknown, query: string): ConformanceSetup<object> {
	return {
		part,
		wrapper: MenuWrapper,
		state: {
			on: { in: "popup", defaultOpen: true, filters: true, query, hasInput: part !== Menu.Input },
			isOn: () => true,
		},
	};
}

describeConformance("Menu.Input", { ...inFilterable(Menu.Input, ""), isInput: true });
describeConformance("Menu.Clear", inFilterable(Menu.Clear, "ap"));
describeConformance("Menu.Empty", inFilterable(Menu.Empty, ""));

/** A checkable item, or a part of one, with the state it shows while it is ticked. */
const ticked = (part: unknown, place: string): ConformanceSetup<{ checked: boolean }> => ({
	part,
	wrapper: MenuCheckedWrapper,
	state: { on: { in: place, isOn: true }, isOn: ({ checked }) => checked },
});

describeConformance("Menu.CheckboxItem", {
	...ticked(Menu.CheckboxItem, "group"),
	props: { checked: true },
});
describeConformance("Menu.CheckboxItemIndicator", ticked(Menu.CheckboxItemIndicator, "checkbox"));
describeConformance("Menu.RadioItem", {
	...ticked(Menu.RadioItem, "group"),
	props: { value: "one" },
});
describeConformance("Menu.RadioItemIndicator", ticked(Menu.RadioItemIndicator, "radio"));
describeConformance("Menu.SubmenuTrigger", {
	part: Menu.SubmenuTrigger,
	wrapper: MenuCheckedWrapper,
	state: { on: { in: "submenu", isOn: true }, isOn: ({ open }: { open: boolean }) => open },
});
