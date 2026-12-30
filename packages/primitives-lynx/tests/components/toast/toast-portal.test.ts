import { hostApp, type ScreenElement } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { later } from "../../kit/kit-time.js";
import { byId, drawDesktop, drawPhone, holdClock, tap } from "../../kit/kit-toast.js";

holdClock();

const layer = (): ScreenElement => byId("portal").parent!;

describe("Toast.Portal", () => {
	it("lays the toasts over the page, which keeps its taps, its focus and its keyboard", async () => {
		const { log, add, phone } = await drawPhone();
		await add("one");
		expect([layer().tag, layer().attribute("visible"), layer().attribute("ignore-focus")]).toEqual([
			"overlay",
			true,
			true,
		]);
		// As large as the page, and it lets a tap through but on a toast.
		expect(byId("portal")).toHaveStyle({ width: "100vw", height: "100vh" });
		expect(["portal", "viewport", "one"].map((id) => byId(id).attribute("event-through"))).toEqual([
			true,
			true,
			false,
		]);
		await phone.tap(byId("note"));
		await phone.tap(byId("one title"));
		expect(phone.keyboard).toBe("note");
		await tap("send");
		expect(log).toEqual(["send"]);
	});

	it("is there only while there are toasts, so that Back is the page's", async () => {
		const { add } = await drawPhone();
		const isVisible = () => byId("viewport").parent!.parent!.attribute("visible");
		expect(isVisible()).toBe(false);
		await add("one");
		expect(isVisible()).toBe(true);
		await tap("one close");
		await later();
		expect(isVisible()).toBe(false);
	});

	it("lies in the page while Android's keyboard is open, which draws a window above it", async () => {
		const { add } = await drawPhone();
		await add("one");
		await hostApp.sendEvent("keyboardstatuschanged", "on", 300);
		expect(layer().tag).toBe("page");
		expect(byId("portal")).toHaveStyle({ "pointer-events": "none" });
		expect(byId("one")).toHaveStyle({ "pointer-events": "auto" });
		await tap("one close");
		await later();
		await hostApp.sendEvent("keyboardstatuschanged", "off", 0);
		expect(layer().tag).toBe("overlay");
	});

	it.each(["iOS", "macOS"] as const)(
		"stays in its layer with a keyboard on %s",
		async (platform) => {
			const { add } = platform === "iOS" ? await drawPhone({}, "iOS") : await drawDesktop();
			await add("one");
			await hostApp.sendEvent("keyboardstatuschanged", "on", 300);
			expect(layer().tag).toBe("overlay");
		},
	);

	it("keeps the time of the toasts that move with it", async () => {
		const { add } = await drawPhone();
		await add("one");
		await later(3000);
		await hostApp.sendEvent("keyboardstatuschanged", "on", 300);
		await later(2000);
		await later();
		expect(byId("viewport").children).toEqual([]);
	});
});
