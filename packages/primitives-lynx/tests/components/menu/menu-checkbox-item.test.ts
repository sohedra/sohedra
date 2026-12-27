// Menu's checkbox and radio items on Lynx: a tap ticks them, the menu stays open, and a screen reader is
// told.
import { render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import MenuView from "./fixtures/menu-view.svelte";

const byId = (id: string) => screen.getByTestId(id);
const tap = (id: string) => userEvent.tap(byId(id));
const isShown = (id: string) => screen.queryAllByTestId(id).length > 0;

async function draw(props: Record<string, unknown> = {}) {
	const log: string[] = [];
	await render(MenuView, { props: { log, ...props } });
	await tap("trigger");
	log.length = 0;
	return log;
}

describe("Menu.CheckboxItem", () => {
	it("toggles, keeps the menu open and tells a screen reader", async () => {
		const log = await draw();
		expect(isShown("wrap-on")).toBe(false);
		await tap("wrap");
		expect(isShown("wrap-on")).toBe(true);
		expect(byId("wrap").attribute("accessibility-traits")).toContain("selected");
		await tap("wrap");
		expect(log).toEqual(["wrap:true", "wrap:false"]);
		expect(isShown("popup")).toBe(true);
	});

	it("closes the menu with `closeOnClick`", async () => {
		const log = await draw({ wrap: { closeOnClick: true } });
		await tap("wrap");
		expect(log).toEqual(["wrap:true", "view:false:item-press"]);
	});

	it("stays as it is when the change is canceled, and while it is disabled", async () => {
		const onCheckedChange = (_: boolean, details: { cancel(): void }) => details.cancel();
		await draw({ wrap: { onCheckedChange } });
		await tap("wrap");
		expect(isShown("wrap-on")).toBe(false);
	});

	it("takes no tap while it is disabled", async () => {
		const log = await draw({ wrap: { disabled: true } });
		await tap("wrap");
		expect(log).toEqual([]);
	});
});

describe("Menu.RadioItem", () => {
	it("chooses its value alone", async () => {
		const log = await draw();
		await tap("theme");
		expect([isShown("light-on"), isShown("dark-on")]).toEqual([true, false]);
		await tap("dark");
		expect([isShown("light-on"), isShown("dark-on")]).toEqual([false, true]);
		expect(log).toEqual(["theme:true:trigger-press", "theme:dark"]);
	});
});
