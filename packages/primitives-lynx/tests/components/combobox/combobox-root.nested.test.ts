import { render } from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import {
	byId,
	goBack,
	highlighted,
	isShown,
	items,
	tap,
	type,
	typed,
} from "../../kit/kit-combobox.js";
import { startDesktop, startPhone } from "../../kit/kit-focus.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import ComboboxInMenu from "./fixtures/combobox-in-menu.svelte";
import ComboboxInPanel from "./fixtures/combobox-in-panel.svelte";
import ComboboxInToolbar from "./fixtures/combobox-in-toolbar.svelte";
import ComboboxInputLast from "./fixtures/combobox-input-last.svelte";

holdTimers();

async function drawInPanel(
	props: Partial<ComponentProps<typeof ComboboxInPanel>> = {},
	platform: "Android" | "macOS" = "Android",
) {
	const log: string[] = [];
	const page = await render(ComboboxInPanel, {
		systemInfo: { platform },
		props: { log, ...props },
	});
	await tap("panel-trigger");
	await later();
	return { log, ...page };
}
const shown = () => [isShown("popup"), isShown("panel")];
const panels = [
	{ panel: "popover", isInside: false },
	{ panel: "popover", isInside: true },
	{ panel: "dialog", isInside: false },
	{ panel: "dialog", isInside: true },
] as const;

describe.each(panels)("Combobox in a $panel, its input in the popup: $isInside", (props) => {
	it("leaves the panel open once an item is taken", async () => {
		await drawInPanel(props);
		await tap("trigger");
		await tap("Berlin");
		await later();
		expect(shown()).toEqual([false, true]);
	});

	it("closes alone on a tap beside it in the panel", async () => {
		await drawInPanel(props);
		await tap("trigger");
		await tap("title");
		await later();
		expect(shown()).toEqual([false, true]);
	});

	it("closes alone on Escape, which then closes the panel", async () => {
		await drawInPanel(props, "macOS");
		const desktop = startDesktop();
		await desktop.focus(byId(props.isInside ? "trigger" : "input"));
		await desktop.press("ArrowDown");
		await later();
		await desktop.press("Escape");
		await later();
		expect(shown()).toEqual([false, true]);
		await desktop.press("Escape");
		await later();
		expect(shown()).toEqual([false, false]);
	});
});

describe("Combobox in a popup", () => {
	it("empties its value on Escape before the dialog around it closes", async () => {
		await drawInPanel({ panel: "dialog", defaultValue: "Berlin" }, "macOS");
		const desktop = startDesktop();
		await desktop.focus(byId("input"));
		await desktop.press("Escape");
		await later();
		expect([typed(), shown()]).toEqual(["", [false, true]]);
		await desktop.press("Escape");
		await later();
		expect(isShown("panel")).toBe(false);
	});

	it.each([true, false])(
		"leaves Escape on a list without a match to the dialog unless it says so: %s",
		async (hasEmpty) => {
			await drawInPanel({ panel: "dialog", hasEmpty }, "macOS");
			const desktop = startDesktop();
			await desktop.focus(byId("input"));
			await desktop.type("xyz");
			await later();
			await desktop.press("Escape");
			await later();
			expect(shown()).toEqual([false, hasEmpty]);
		},
	);

	it("lets the panel hear one Back too once the app says so", async () => {
		await drawInPanel({
			isInside: true,
			onOpenChange: (open, details) => {
				if (!open) {
					details.allowPropagation();
				}
			},
		});
		await tap("trigger");
		await goBack();
		await later();
		expect(shown()).toEqual([false, false]);
	});

	it.each([
		{ where: "in its own popup", isInside: true, isPanelOpen: true },
		{ where: "in the panel", isInside: false, isPanelOpen: false },
	])("lets an Escape go on only to the panel with the focus: $where", async (props) => {
		await drawInPanel(
			{
				isInside: props.isInside,
				onOpenChange: (open, details) => {
					if (!open) {
						details.allowPropagation();
					}
				},
			},
			"macOS",
		);
		const desktop = startDesktop();
		await desktop.click(byId("trigger"));
		await later();
		await desktop.press("Escape");
		await later();
		expect(shown()).toEqual([false, props.isPanelOpen]);
	});

	it("closes alone on Back with the input in it, then the panel does", async () => {
		await drawInPanel({ isInside: true });
		await tap("trigger");
		await goBack();
		await later();
		expect(shown()).toEqual([false, true]);
		await goBack("panel");
		await later();
		expect(shown()).toEqual([false, false]);
	});

	/** The test ids of what the popup is in. */
	function around(): unknown[] {
		const found: unknown[] = [];
		for (let at = byId("popup").parent; at; at = at.parent) {
			found.push(at.attribute("data-testid"));
		}
		return found;
	}

	it("draws its list in the panel around it", async () => {
		await drawInPanel();
		await tap("input");
		expect(around()).toContain("panel-portal");
	});

	it("draws it there too where the app has written the input after the popup", async () => {
		await render(ComboboxInputLast);
		expect(around()).toContain("dialog-portal");
	});

	it("keeps a phone's keyboard as an item is tapped, and closes it with the panel", async () => {
		await drawInPanel({ multiple: true });
		const phone = startPhone();
		await phone.tap(byId("input"));
		await phone.tap(byId("Berlin"));
		await phone.tap(byId("Athens"));
		expect([phone.keyboard, isShown("panel")]).toEqual(["input", true]);
	});

	it("closes both on a tap on the page", async () => {
		await drawInPanel();
		await tap("input");
		await tap("save");
		await later();
		expect(shown()).toEqual([false, false]);
	});
});

describe("Combobox in a menu's popup", () => {
	async function draw() {
		const log: string[] = [];
		await render(ComboboxInMenu, { systemInfo: { platform: "macOS" }, props: { log } });
		const desktop = startDesktop();
		await later();
		await desktop.focus(byId("input"));
		return { log, desktop };
	}

	it.each([false, true])(
		"opens with an arrow on its trigger, its input in it: %s",
		async (isInside) => {
			await render(ComboboxInMenu, { systemInfo: { platform: "macOS" }, props: { isInside } });
			const desktop = startDesktop();
			await later();
			await desktop.focus(byId("trigger"));
			await desktop.press("ArrowDown");
			await later();
			expect(isShown("popup")).toBe(true);
			expect(highlighted().filter((name) => name === "Share" || name === "Send")).toEqual([]);
			expect(desktop.focused).toBe("input");
		},
	);

	it("has the arrows and letters for its own list", async () => {
		const { desktop } = await draw();
		await desktop.type("s");
		await later();
		expect([items(), desktop.focused]).toEqual([["Share", "Send", "Athens", "São Paulo"], "input"]);
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["Athens"]);
	});

	it("takes an item with Enter, and leaves the menu open", async () => {
		const { log, desktop } = await draw();
		await desktop.type("bo");
		await desktop.press("ArrowDown");
		await desktop.press("Enter");
		await later();
		expect([typed(), isShown("popup"), isShown("menu")]).toEqual(["Bologna", false, true]);
		expect(log.filter((entry) => entry.startsWith("menu"))).toEqual([]);
	});

	it("closes alone on Escape", async () => {
		const { desktop } = await draw();
		await desktop.press("ArrowDown");
		await later();
		await desktop.press("Escape");
		await later();
		expect([isShown("popup"), isShown("menu")]).toEqual([false, true]);
	});

	it("takes a letter on its closed trigger for itself", async () => {
		const log: string[] = [];
		await render(ComboboxInMenu, {
			systemInfo: { platform: "macOS" },
			props: { log, isInside: true },
		});
		const desktop = startDesktop();
		await later();
		await desktop.focus(byId("trigger"));
		await desktop.press("s");
		await later();
		expect([byId("value").text, highlighted(), desktop.focused]).toEqual([
			"São Paulo",
			[],
			"trigger",
		]);
	});
});

describe("Combobox in a toolbar", () => {
	it("keeps the arrows of its input, and opens", async () => {
		await render(ComboboxInToolbar, { systemInfo: { platform: "macOS" } });
		const desktop = startDesktop();
		await desktop.focus(byId("input"));
		await type("b");
		await later();
		await desktop.press("ArrowRight");
		expect(desktop.focused).toBe("input");
		await desktop.press("ArrowDown");
		await desktop.press("Enter");
		await later();
		expect(typed()).toBe("Berlin");
	});
});
