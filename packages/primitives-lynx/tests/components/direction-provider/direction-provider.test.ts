import { fireEvent, render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { startDesktop } from "../../kit/kit-focus.js";
import { byId, tap } from "../../kit/kit-screen.js";
import DirectionProviderPage from "./fixtures/direction-provider-page.svelte";

const read = (...names: string[]) => names.map((name) => byId(name).text);

describe("DirectionProvider", () => {
	it("is left to right without a direction, as the page is without it", async () => {
		await render(DirectionProviderPage);
		expect(read("outside", "article")).toEqual(["ltr", "ltr"]);
	});

	it("tells what is in it its direction, up to the next one, and follows the app", async () => {
		const { rerender } = await render(DirectionProviderPage, { props: { direction: "rtl" } });
		expect(read("outside", "article", "quote")).toEqual(["ltr", "rtl", "ltr"]);
		await rerender({ direction: "ltr", quoteDirection: "rtl" });
		expect(read("outside", "article", "quote")).toEqual(["ltr", "ltr", "rtl"]);
	});

	it("turns the arrow keys of a control in it around, also of one in use", async () => {
		const { rerender } = await render(DirectionProviderPage, {
			systemInfo: { platform: "macOS" },
			props: { direction: "rtl" },
		});
		const desktop = startDesktop();
		await desktop.focus(byId("b"));
		await desktop.press("ArrowRight");
		expect(desktop.focused).toBe("a");
		await rerender({ direction: "ltr" });
		await desktop.press("ArrowRight");
		expect(desktop.focused).toBe("b");
	});

	it("moves an open popover to the other side, and reaches what is in it", async () => {
		const { rerender } = await render(DirectionProviderPage, { props: { direction: "ltr" } });
		await fireEvent.layout(byId("page"), { left: 0, top: 0, width: 390, height: 844 });
		await fireEvent.layout(byId("trigger"), { left: 150, top: 60, width: 100, height: 40 });
		await tap("trigger");
		await fireEvent.layout(byId("positioner"), { left: 0, top: 0, width: 80, height: 40 });
		expect([byId("positioner").style("left"), byId("popup").text]).toEqual(["250px", "ltr"]);
		await rerender({ direction: "rtl" });
		expect([byId("positioner").style("left"), byId("popup").text]).toEqual(["70px", "rtl"]);
	});
});
