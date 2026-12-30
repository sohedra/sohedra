import { resetLogs } from "@sohedra/primitives-core/foundation/kernel";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Menu } from "../../../src/index.js";
import { drawMenu } from "../../kit/kit-menu.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import MenuMisplaced from "./fixtures/menu-misplaced.svelte";

afterEach(() => {
	vi.restoreAllMocks();
	resetLogs();
});

describe("Menu", () => {
	it.each([
		{ name: "Portal", at: "nothing", needs: "Root" },
		{ name: "Backdrop", at: "nothing", needs: "Root" },
		{ name: "Positioner", at: "root", needs: "Portal" },
		{ name: "Popup", at: "root", needs: "Positioner" },
		{ name: "Arrow", at: "root", needs: "Positioner" },
		{ name: "Viewport", at: "nothing", needs: "Root" },
		{ name: "List", at: "nothing", needs: "Root" },
		{ name: "Item", at: "nothing", needs: "Root" },
		{ name: "CheckboxItem", at: "nothing", needs: "Root" },
		{ name: "CheckboxItemIndicator", at: "popup", needs: "CheckboxItem" },
		{ name: "RadioItem", at: "popup", needs: "RadioGroup" },
		{ name: "RadioItemIndicator", at: "popup", needs: "RadioItem" },
		{ name: "GroupLabel", at: "popup", needs: "Group" },
		{ name: "SubmenuTrigger", at: "popup", needs: "SubmenuRoot" },
		{ name: "SubmenuRoot", at: "nothing", needs: "Root" },
	] as const)("throws for a $name outside a $needs", async ({ name, at, needs }) => {
		await expect(drawScreen(MenuMisplaced, { part: Menu[name], at })).rejects.toThrow(
			`Sohedra: <Menu.${name}> must be placed within <Menu.${needs}>.`,
		);
	});

	it("throws for a Trigger with neither a Root nor a handle", async () => {
		await expect(drawScreen(MenuMisplaced, { part: Menu.Trigger })).rejects.toThrow(
			"<Menu.Trigger>",
		);
	});

	it.each(
		(["Input", "Clear", "Empty"] as const).flatMap((name) => [
			{ name, at: "nothing" as const, where: "on its own" },
			{ name, at: "popup" as const, where: "in a menu without a FilterProvider" },
		]),
	)("throws for a $name $where", async ({ name, at }) => {
		await expect(drawScreen(MenuMisplaced, { part: Menu[name], at })).rejects.toThrow(
			`Sohedra: <Menu.${name}> must be placed in a menu wrapped in <Menu.FilterProvider>.`,
		);
	});

	it("tells of a `defaultOpen` that changes, which does nothing", async () => {
		const told = vi.spyOn(console, "error").mockImplementation(() => {});
		const { props, act, listed } = await drawMenu({ root: { defaultOpen: false } });
		props.root = { defaultOpen: true };
		await act();
		expect(told).toHaveBeenCalledWith(expect.stringContaining("default open state"));
		expect(listed()).toBeNull();
	});

	it("tells of a submenu's `modal`, which does nothing", async () => {
		const told = vi.spyOn(console, "warn").mockImplementation(() => {});
		await drawScreen(MenuMisplaced, { part: Menu.SubmenuRoot, at: "popup", modal: true });
		expect(told).toHaveBeenCalledWith(expect.stringContaining("The `modal` prop"));
	});

	it("tells of an open filterable menu without its Input, and of none that has it or is closed", async () => {
		const told = vi.spyOn(console, "warn").mockImplementation(() => {});
		const complete = await drawMenu({ filter: {}, root: { defaultOpen: true } });
		await complete.press("Escape");
		await complete.click("trigger");
		await drawMenu({ filter: {}, hasInput: false, portal: { keepMounted: true } });
		expect(told).not.toHaveBeenCalled();
		await drawMenu({ filter: {}, hasInput: false, root: { defaultOpen: true } });
		expect(told).toHaveBeenCalledWith(
			expect.stringContaining("A filterable menu opened without a <Menu.Input>."),
		);
	});
});
