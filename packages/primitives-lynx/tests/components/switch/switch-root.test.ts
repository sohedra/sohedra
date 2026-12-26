// Switch.Root on Lynx: a tap toggles it and says so to `onCheckedChange`; a canceled or disabled
// switch keeps its state; assistive technology hears a switch.
import { render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import type { SwitchRootChangeEventDetails } from "../../../src/index.js";
import SwitchDemo from "./fixtures/switch-demo.svelte";

type Change = { checked: boolean; details: SwitchRootChangeEventDetails };

describe("Switch.Root", () => {
	it("toggles on a tap, and says so to `onCheckedChange`", async () => {
		const changes: Change[] = [];
		await render(SwitchDemo, { props: { changes } });
		await userEvent.tap(screen.getByRole("switch"));
		expect(screen.getByRole("switch")).toHaveTextContent("on");
		await userEvent.tap(screen.getByRole("switch"));
		expect(screen.getByRole("switch")).toHaveTextContent("off");
		expect(changes.map(({ checked, details }) => [checked, details.reason])).toEqual([
			[true, "none"],
			[false, "none"],
		]);
	});

	it("keeps its state when the change is canceled", async () => {
		await render(SwitchDemo, { props: { cancel: true } });
		await userEvent.tap(screen.getByRole("switch"));
		expect(screen.getByRole("switch")).toHaveTextContent("off");
	});

	it("keeps its state while disabled", async () => {
		await render(SwitchDemo, { props: { disabled: true } });
		await userEvent.tap(screen.getByRole("switch"));
		expect(screen.getByRole("switch")).toHaveTextContent("off");
	});

	it("tells assistive technology it is a switch, and whether it is on", async () => {
		await render(SwitchDemo);
		const root = screen.getByTestId("switch");
		expect(root.attribute("accessibility-role-description")).toBe("switch");
		expect(root.attribute("accessibility-traits")).toBe("button");
		await userEvent.tap(root);
		expect(root.attribute("accessibility-traits")).toBe("button,selected");
	});
});
