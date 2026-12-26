// The part contract, on every part of Tabs that renders an element.
import { fireEvent, screen } from "@sohedra/svelte-lynx/testing";

import type {
	TabsIndicatorState,
	TabsListState,
	TabsPanelState,
	TabsRootState,
	TabsTabState,
} from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";

const vertical = (extra: Record<string, unknown> = {}) => ({
	on: { ...extra, orientation: "vertical" },
	off: { ...extra, orientation: "horizontal" },
	isOn: (state: { orientation: string }) => state.orientation === "vertical",
	className: "ui-orientation-vertical",
});

describeConformance<TabsRootState>("Tabs.Root", {
	state: vertical(),
});

describeConformance<TabsListState>("Tabs.List", {
	wrapper: "tabs",
	state: vertical(),
});

describeConformance<TabsTabState>("Tabs.Tab", {
	wrapper: "tabs",
	props: { value: "one" },
	state: {
		on: { in: "list", defaultValue: "one", value: "one" },
		off: { in: "list", defaultValue: "one", value: null },
		isOn: (state) => state.active,
		className: "ui-active",
	},
});

describeConformance<TabsPanelState>("Tabs.Panel", {
	wrapper: "tabs",
	props: { value: "one" },
	state: vertical({ defaultValue: "one" }),
});

describeConformance<TabsIndicatorState>("Tabs.Indicator", {
	wrapper: "tabs",
	state: vertical({ in: "tab-list", defaultValue: "one" }),
	async ready() {
		const box = { left: 0, top: 0, width: 40, height: 20 };
		await fireEvent.layout(screen.getByTestId("list"), box);
		await fireEvent.layout(screen.getByTestId("tab"), box);
	},
});
