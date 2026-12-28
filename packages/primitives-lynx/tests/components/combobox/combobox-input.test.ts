// Combobox.Input on Lynx: text an input method composes, the confirm key, and where its popup lies.
import { fireEvent, hostApp, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { startDesktop } from "../../kit/kit-focus.js";
import ComboboxDemo from "./fixtures/combobox-demo.svelte";
import ComboboxInDialog from "./fixtures/combobox-in-dialog.svelte";

const byId = (id: string) => screen.getByTestId(id);
const tap = (id: string) => userEvent.tap(byId(id));
const input = (value: string, isComposing: boolean) =>
	fireEvent(byId("input"), "input", { value, isComposing });
const listed = () =>
	["Ankara", "Berlin", "Bologna"].filter((id) => screen.queryAllByTestId(id).length > 0);

async function draw(
	props: Record<string, unknown> = {},
	systemInfo: { platform?: "iOS" | "macOS" } = {},
) {
	const log: string[] = [];
	await render(ComboboxDemo, { systemInfo, props: { log, ...props } });
	return log;
}
const highlighted = () =>
	listed().filter((id) => String(byId(id).attribute("class")).includes("ui-highlighted"));

describe("Combobox.Input", () => {
	it("filters by a composed text that is taken over as it was", async () => {
		await draw({}, { platform: "iOS" });
		await input("be", true);
		expect(listed()).toEqual(["Ankara", "Berlin", "Bologna"]);
		await input("be", false);
		expect(listed()).toEqual(["Berlin"]);
	});

	it("shows the item taken in the middle of a composition", async () => {
		await draw({}, { platform: "iOS" });
		const written: unknown[] = [];
		hostApp.answer("setValue", (params) => void written.push(params));
		await input("be", true);
		await tap("Berlin");
		await fireEvent(byId("input"), "blur");
		expect(written).toContainEqual({ value: "Berlin" });
	});

	it("starts the list from the top as something is typed", async () => {
		await draw({ defaultOpen: true });
		const scrolls: unknown[] = [];
		hostApp.answer("scrollTo", (params) => void scrolls.push(params));
		await input("b", false);
		await fireEvent(byId("input"), "blur");
		expect(scrolls).toEqual([{ index: 0, smooth: false }]);
	});

	it("submits no form from inside the popup", async () => {
		const log = await draw({ isInside: true, defaultValue: "Berlin" });
		await tap("trigger");
		await input("zz", false);
		await fireEvent(byId("input"), "confirm", { value: "zz" });
		expect(log).toEqual(["true:trigger-press", "false:none"]);
	});

	it("only takes the item on a desktop's Enter, which confirms the text too", async () => {
		const log = await draw({ autoHighlight: true }, { platform: "macOS" });
		await input("be", false);
		await fireEvent(byId("input"), "keydown", { key: "Enter" });
		await fireEvent(byId("input"), "confirm", { value: "Berlin" });
		expect(log).toEqual(["true:input-change", '"Berlin":item-press', "false:item-press"]);
	});

	it("closes the list on a desktop's Escape, and leaves the value", async () => {
		const log = await draw({ defaultValue: "Berlin" }, { platform: "macOS" });
		await tap("input");
		await fireEvent(byId("input"), "keydown", { key: "Escape" });
		expect(log).toEqual(["true:input-press", "false:escape-key"]);
		expect(byId("input").text).toBe("Berlin");
	});

	it("clears its value on the next Escape, and leaves the dialog around it open", async () => {
		await render(ComboboxInDialog, {
			systemInfo: { platform: "macOS" },
			props: { defaultValue: "Berlin" },
		});
		const escape = () => fireEvent(byId("input"), "keydown", { key: "Escape" });
		await escape();
		expect(byId("input").text).toBe("");
		await escape();
		expect(screen.queryAllByTestId("input")).toEqual([]);
	});

	it("keeps a desktop's focus while the mouse highlights an item, which Enter takes", async () => {
		const log = await draw({}, { platform: "macOS" });
		const desktop = startDesktop();
		await desktop.click(byId("input"));
		await desktop.hover(byId("Berlin"));
		expect([highlighted(), desktop.focused]).toEqual([["Berlin"], "input"]);
		await desktop.hover(byId("Bologna"));
		expect([highlighted(), desktop.focused]).toEqual([["Bologna"], "input"]);
		await desktop.press("Enter");
		expect(log).toContain('"Bologna":item-press');
	});

	it.each(["iOS", "macOS"] as const)(
		"leaves a button in an item its press, before the item takes it, on %s",
		async (platform) => {
			const heard: string[] = [];
			const remove = (name: string) => ({ ontap: () => void heard.push(`remove ${name}`) });
			const onValueChange = (value: unknown) => void heard.push(`value ${String(value)}`);
			await draw({ defaultOpen: true, remove, onValueChange }, { platform });
			if (platform === "iOS") {
				await tap("remove Berlin");
			} else {
				await startDesktop().click(byId("remove Berlin"));
			}
			expect(heard).toEqual(["remove Berlin", "value Berlin"]);
		},
	);

	it("has no item highlighted once the mouse has left the list", async () => {
		await draw({}, { platform: "macOS" });
		const desktop = startDesktop();
		await desktop.click(byId("input"));
		await desktop.hover(byId("Berlin"));
		await desktop.hover(byId("page"));
		await expect.poll(highlighted).toEqual([]);
		expect(desktop.focused).toBe("input");
	});

	it("takes the first item shown with the confirm key, once the app has put them in another order", async () => {
		const log: string[] = [];
		const names = ["Berlin", "Bologna"];
		const { rerender } = await render(ComboboxDemo, {
			props: { log, names, autoHighlight: true },
		});
		await input("b", false);
		expect(highlighted()).toEqual(["Berlin"]);
		await rerender({ names: names.toReversed() });
		for (const id of ["Bologna", "Berlin"]) {
			await fireEvent.layout(byId(id), { left: 0, top: 0, width: 300, height: 44 });
		}
		await fireEvent(byId("input"), "confirm", { value: "b" });
		expect(log).toContain('"Bologna":item-press');
	});

	it("places its popup by the page's place on the screen", async () => {
		await draw();
		// A native bar of 30 lies above the page.
		const below = { left: 24, top: 90, width: 342, height: 48 };
		const boxes: Record<string, object> = {
			page: { left: 0, top: 30, width: 390, height: 800 },
			portal: { left: 0, top: 30, width: 0, height: 0 },
			group: below,
			positioner: { left: 0, top: 30, width: 342, height: 200 },
		};
		hostApp.answer(
			"boundingClientRect",
			(_, element) => boxes[String(element.attribute("data-testid"))],
		);
		await fireEvent.layout(byId("page"), { left: 0, top: 0, width: 390, height: 800 });
		await fireEvent.layout(byId("group"), { left: 24, top: 60, width: 342, height: 48 });
		await tap("input");
		await fireEvent.layout(byId("positioner"), { left: 0, top: 0, width: 342, height: 200 });
		await expect.poll(() => byId("positioner").style("top")).toBe("108px");
	});

	it("draws its popup in the dialog around it, also written after that", async () => {
		await render(ComboboxInDialog, { props: { isInputLast: true } });
		const ids: unknown[] = [];
		for (let at = byId("popup").parent; at; at = at.parent) ids.push(at.attribute("data-testid"));
		expect(ids).toContain("dialog-portal");
	});
});
