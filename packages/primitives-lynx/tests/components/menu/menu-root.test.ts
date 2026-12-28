// Menu on Lynx: a tap opens it, an item's press closes it, and what is beside it or Back does too.
import { fireEvent, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import MenuDemo from "./fixtures/menu-demo.svelte";
import MenuDetached from "./fixtures/menu-detached.svelte";

const byId = (id: string) => screen.getByTestId(id);
const tap = (id: string) => userEvent.tap(byId(id));
const isShown = (id: string) => screen.queryAllByTestId(id).length > 0;

async function draw(props: Record<string, unknown> = {}) {
	const log: string[] = [];
	await render(MenuDemo, { props: { log, ...props } });
	return log;
}

describe("Menu.Root", () => {
	it("opens from its trigger, and closes once an item is pressed", async () => {
		const log = await draw();
		await tap("trigger");
		expect(isShown("popup")).toBe(true);
		await tap("Cut");
		expect(log).toEqual(["true:trigger-press", "Cut", "false:item-press"]);
		expect(isShown("popup")).toBe(false);
	});

	it("stays open for an item with `closeOnClick={false}`", async () => {
		const log = await draw({ defaultOpen: true, item: { closeOnClick: false } });
		await tap("Cut");
		expect(log).toEqual(["Cut"]);
	});

	it("takes no press on a disabled item, and says so to a screen reader", async () => {
		const log = await draw({ defaultOpen: true });
		await tap("Paste");
		expect(log).toEqual([]);
		expect(byId("Paste").attribute("accessibility-traits")).toContain("disabled");
		expect(byId("Copy").attribute("accessibility-label")).toBe("Copy");
	});

	it("closes on a tap beside it and on Back", async () => {
		const log = await draw();
		await tap("trigger");
		await tap("backdrop");
		await tap("trigger");
		// Android's Back, which it asks a layer with.
		let layer = byId("popup");
		while (layer.tag !== "overlay") layer = layer.parent!;
		await fireEvent(layer, "requestclose");
		expect(log.filter((entry) => entry.startsWith("false"))).toEqual([
			"false:outside-press",
			"false:escape-key",
		]);
	});

	it("closes on a desktop's Escape", async () => {
		const log: string[] = [];
		await render(MenuDemo, {
			systemInfo: { platform: "macOS" },
			props: { log, defaultOpen: true },
		});
		await fireEvent(byId("Cut"), "keydown", { key: "Escape" });
		expect(log).toEqual(["false:escape-key"]);
	});

	it("opens nothing while it is disabled", async () => {
		const log = await draw({ disabled: true });
		await tap("trigger");
		expect(log).toEqual([]);
	});

	it("tells its styles the room for it and the size of its trigger", async () => {
		await draw();
		await fireEvent.layout(byId("page"), { left: 0, top: 0, width: 390, height: 844 });
		await fireEvent.layout(byId("trigger"), { left: 24, top: 60, width: 160, height: 40 });
		await tap("trigger");
		await fireEvent.layout(byId("positioner"), { left: 0, top: 0, width: 200, height: 120 });
		expect(byId("positioner").style("--anchor-width")).toBe("160px");
		expect(byId("positioner").style("--available-height")).toBe("739px");
		expect(byId("popup").style("max-height")).toBe("var(--available-height)");
	});

	it("shows the payload of the trigger that opened it", async () => {
		await render(MenuDetached);
		await tap("two");
		expect(byId("file").text).toBe("plan.md");
	});
});
