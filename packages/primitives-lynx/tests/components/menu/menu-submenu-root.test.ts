// Submenus on Lynx: a tap opens and closes one, a sibling closes it, and an item's press closes all.
import { fireEvent, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import MenuView from "./fixtures/menu-view.svelte";

const byId = (id: string) => screen.getByTestId(id);
const tap = (id: string) => userEvent.tap(byId(id));
const open = () =>
	["popup", "theme-popup", "more-popup", "zoom-popup"].filter(
		(id) => screen.queryAllByTestId(id).length > 0,
	);

async function draw(props: Record<string, unknown> = {}) {
	const log: string[] = [];
	await render(MenuView, { props: { log, ...props } });
	await tap("trigger");
	return log;
}

describe("Menu.SubmenuRoot", () => {
	it("opens beside its trigger on a tap, and closes on the next", async () => {
		await draw();
		await tap("theme");
		expect(open()).toEqual(["popup", "theme-popup"]);
		expect(byId("theme-popup-positioner").attribute("class")).toContain("ui-side-inline-end");
		expect(byId("theme-popup").attribute("class")).toContain("ui-nested");
		await tap("theme");
		expect(open()).toEqual(["popup"]);
	});

	it("closes as another opens", async () => {
		await draw();
		await tap("theme");
		await tap("zoom");
		expect(open()).toEqual(["popup", "zoom-popup"]);
	});

	it("closes with the whole menu once an item in it is pressed", async () => {
		await draw();
		await tap("theme");
		await tap("more");
		expect(open()).toEqual(["popup", "theme-popup", "more-popup"]);
		await tap("contrast");
		expect(open()).toEqual([]);
	});

	it("closes one at a time on Back", async () => {
		await draw();
		await tap("theme");
		// Android's Back, which it asks a layer with.
		const back = async (id: string) => {
			let layer = byId(id);
			while (layer.tag !== "overlay") layer = layer.parent!;
			await fireEvent(layer, "requestclose");
		};
		await back("theme-popup");
		expect(open()).toEqual(["popup"]);
		await back("popup");
		expect(open()).toEqual([]);
	});

	it("looks for what is typed on its open trigger among its own items", async () => {
		await render(MenuView, { systemInfo: { platform: "macOS" } });
		await tap("trigger");
		await tap("theme");
		await fireEvent(byId("theme"), "keydown", { key: "d" });
		await expect.poll(() => byId("dark").attribute("class")).toContain("ui-highlighted");
		expect(open()).toEqual(["popup", "theme-popup"]);
	});

	it("opens nothing from a disabled trigger", async () => {
		await draw({ isDisabled: true });
		await tap("theme");
		expect(open()).toEqual(["popup"]);
	});
});
