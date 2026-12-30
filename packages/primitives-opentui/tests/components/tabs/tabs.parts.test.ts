import { describe, expect, it } from "vitest";

import { drawTabs } from "../../kit/kit-tabs.js";

describe("Tabs' parts", () => {
	it("are told what their state is", async () => {
		const told: Record<string, object[]> = {};
		const { click } = await drawTabs({
			root: { defaultValue: "Home" },
			tabs: [
				{ name: "Home", panel: { keepMounted: true } },
				{ name: "Files" },
				{ name: "Log", props: { disabled: true } },
			],
			told,
		});
		const last = (part: string) => told[part]?.at(-1);
		const still = { orientation: "horizontal", tabActivationDirection: "none" };
		expect(last("Root")).toEqual(still);
		expect(last("List")).toEqual(still);
		expect(last("Tab Home")).toEqual({ ...still, active: true, disabled: false });
		expect(last("Tab Log")).toEqual({ ...still, active: false, disabled: true });
		expect(last("Panel Home")).toEqual({ ...still, hidden: false, transitionStatus: undefined });
		await click("tab Files");
		expect(last("Tab Home")).toMatchObject({ active: false });
		expect(last("Tab Files")).toMatchObject({ active: true });
		expect(last("Panel Home")).toMatchObject({ hidden: true });
		expect(last("Panel Files")).toMatchObject({ hidden: false });
	});
});
