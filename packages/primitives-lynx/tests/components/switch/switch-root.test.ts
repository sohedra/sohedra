// Switch.Root on Lynx: a tap toggles it and says so to `onCheckedChange`; a canceled or disabled
// switch keeps its state; assistive technology hears a switch.
import { fireEvent, render, screen } from "@sohedra/lynx/testing";
import { describe, expect, it } from "vitest";

import type { SwitchRootChangeEventDetails } from "../../../src/index.js";
import { byId } from "../../kit/kit-layout.js";
import SwitchDemo from "./fixtures/switch-demo.svelte";

type Change = { checked: boolean; details: SwitchRootChangeEventDetails };

describe("Switch.Root", () => {
	it("toggles on a tap, and says so to `onCheckedChange`", async () => {
		const changes: Change[] = [];
		await render(SwitchDemo, { props: { changes } });
		await fireEvent.tap(byId("switch"));
		expect(screen.getByText("on")).toBeTruthy();
		await fireEvent.tap(byId("switch"));
		expect(screen.getByText("off")).toBeTruthy();
		expect(changes.map(({ checked, details }) => [checked, details.reason])).toEqual([
			[true, "none"],
			[false, "none"],
		]);
	});

	it("keeps its state when the change is canceled", async () => {
		await render(SwitchDemo, { props: { cancel: true } });
		await fireEvent.tap(byId("switch"));
		expect(screen.getByText("off")).toBeTruthy();
	});

	it("keeps its state while disabled", async () => {
		await render(SwitchDemo, { props: { disabled: true } });
		await fireEvent.tap(byId("switch"));
		expect(screen.getByText("off")).toBeTruthy();
	});

	it("tells assistive technology it is a switch", async () => {
		await render(SwitchDemo);
		expect(byId("switch").getAttribute("accessibility-traits")).toBe("button");
		expect(byId("switch").getAttribute("accessibility-role-description")).toBe("switch");
	});
});
