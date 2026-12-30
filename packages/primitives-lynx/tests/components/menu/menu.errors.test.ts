import { resetLogs } from "@sohedra/primitives-core/foundation/kernel";
import { render } from "@sohedra/svelte-lynx/testing";
import { afterEach, describe, expect, it, vi } from "vitest";

import { drawPhone, tap } from "../../kit/kit-menu.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import MenuOrphan from "./fixtures/menu-orphan.svelte";

holdTimers();
afterEach(() => {
	vi.restoreAllMocks();
	resetLogs();
});

describe("A part of a menu out of its place", () => {
	it.each([
		["Portal", "Menu.Root"],
		["Backdrop", "Menu.Root"],
		["Positioner", "Menu.Root"],
		["Popup", "Menu.Root"],
		["Arrow", "Menu.Root"],
		["Viewport", "Menu.Root"],
		["List", "Menu.Root"],
		["Item", "Menu.Root"],
		["CheckboxItem", "Menu.Root"],
		["RadioItem", "Menu.Root"],
		["CheckboxItemIndicator", "Menu.CheckboxItem"],
		["RadioItemIndicator", "Menu.RadioItem"],
		["SubmenuRoot", "Menu.Root"],
		["SubmenuTrigger", "Menu.SubmenuRoot"],
	] as const)("Menu.%s names %s in its error", async (part, around) => {
		await expect(render(MenuOrphan, { props: { part } })).rejects.toThrow(
			`<Menu.${part}> must be placed within <${around}>`,
		);
	});

	it.each([
		["Positioner", "Menu.Portal"],
		["Popup", "Menu.Positioner"],
		["Arrow", "Menu.Positioner"],
		["RadioItem", "Menu.RadioGroup"],
		["GroupLabel", "Menu.Group"],
		["SubmenuTrigger", "Menu.SubmenuRoot"],
	] as const)("Menu.%s right in the root names %s", async (part, around) => {
		await expect(render(MenuOrphan, { props: { part, isInRoot: true } })).rejects.toThrow(
			`<Menu.${part}> must be placed within <${around}>`,
		);
	});

	it("Menu.Trigger without a root asks for one or a handle", async () => {
		await expect(render(MenuOrphan, { props: { part: "Trigger" } })).rejects.toThrow(
			/<Menu\.Trigger> must be .*<Menu\.Root>.*handle/,
		);
	});

	it.each([
		["Input", false],
		["Input", true],
		["Clear", false],
		["Clear", true],
		["Empty", false],
		["Empty", true],
	] as const)(
		"Menu.%s names Menu.FilterProvider in its error (in a plain menu: %s)",
		async (part, isInRoot) => {
			await expect(render(MenuOrphan, { props: { part, isInRoot } })).rejects.toThrow(
				`<Menu.${part}> must be placed in a menu wrapped in <Menu.FilterProvider>`,
			);
		},
	);
});

describe("A menu's warnings in development", () => {
	it("tell that a new defaultOpen does nothing once the menu has started", async () => {
		const warned = vi.spyOn(console, "warn").mockImplementation(() => {});
		const errored = vi.spyOn(console, "error").mockImplementation(() => {});
		const { rerender } = await drawPhone({ defaultOpen: false });
		await rerender({ defaultOpen: true });
		await later();
		const told = [...warned.mock.calls, ...errored.mock.calls].join();
		expect(told).toContain("changing the default open state of an uncontrolled Menu");
	});

	it("tell of a filterable menu that opens without its input", async () => {
		const warned = vi.spyOn(console, "warn").mockImplementation(() => {});
		await drawPhone({ provider: {}, hasInput: false, keepMounted: true });
		expect(warned).not.toHaveBeenCalled();
		await tap("trigger");
		expect(warned).toHaveBeenCalledWith(
			expect.stringContaining("A filterable menu opened without a <Menu.Input>"),
		);
	});

	it("tell of an open filterable menu whose input the app takes away", async () => {
		const warned = vi.spyOn(console, "warn").mockImplementation(() => {});
		const { rerender } = await drawPhone({ provider: {} });
		await tap("trigger");
		expect(warned).not.toHaveBeenCalled();
		await rerender({ hasInput: false });
		expect(warned.mock.calls.join()).toContain("without a <Menu.Input>");
	});

	it("tell that a submenu's `modal` does nothing", async () => {
		const warned = vi.spyOn(console, "warn").mockImplementation(() => {});
		await drawPhone({
			defaultOpen: true,
			entries: [
				{
					kind: "submenu",
					name: "Recent",
					entries: [],
					// Its type has none: an app's own component may pass it on.
					root: { modal: true } as object,
				},
			],
		});
		expect(warned.mock.calls.join()).toContain("in a submenu or a menubar is ignored");
	});
});
