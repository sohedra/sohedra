import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { startDesktop, startPhone } from "../../kit/kit-focus.js";
import { byId, isShown } from "../../kit/kit-screen.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import InputBesidePopover from "./fixtures/input-beside-popover.svelte";

holdTimers();

describe("Input's focus on a desktop", () => {
	it("stays there when the click that gave it closed a popup", async () => {
		await render(InputBesidePopover, { systemInfo: { platform: "macOS" } });
		const desktop = startDesktop();
		await desktop.click(byId("trigger"));
		await later();
		expect(isShown("popup")).toBe(true);
		await desktop.click(byId("name"));
		await later();
		expect([isShown("popup"), desktop.focused]).toEqual([false, "name"]);
	});
});

it("An Input takes a phone's keyboard also where a tap would leave it to another", async () => {
	await render(InputBesidePopover);
	const phone = startPhone();
	await phone.tap(byId("name"));
	await phone.tap(byId("search"));
	expect(phone.keyboard).toBe("search");
});
