// The part contract, on every part of Tabs that renders a box.
import { Tabs, type TabsRootOrientation, type TabsTabState } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";
import TabsWrapper from "./fixtures/tabs-wrapper.svelte";

const vertical = (extra: Record<string, unknown> = {}) => ({
	on: { ...extra, orientation: "vertical" },
	isOn: (state: { orientation: TabsRootOrientation }) => state.orientation === "vertical",
});

describeConformance("Tabs.Root", {
	part: Tabs.Root,
	state: vertical(),
});

describeConformance("Tabs.List", {
	part: Tabs.List,
	wrapper: TabsWrapper,
	state: vertical(),
});

describeConformance<TabsTabState>("Tabs.Tab", {
	part: Tabs.Tab,
	wrapper: TabsWrapper,
	props: { value: "one" },
	state: { on: { in: "list", defaultValue: "one" }, isOn: (state) => state.active },
});

describeConformance("Tabs.Panel", {
	part: Tabs.Panel,
	wrapper: TabsWrapper,
	props: { value: "one" },
	state: vertical({ defaultValue: "one" }),
});

describeConformance("Tabs.Indicator", {
	part: Tabs.Indicator,
	wrapper: TabsWrapper,
	// Larger than the tab it marks, so what is in it shows.
	props: { width: 20, height: 3 },
	state: vertical({ in: "tab-list", defaultValue: "one" }),
});
