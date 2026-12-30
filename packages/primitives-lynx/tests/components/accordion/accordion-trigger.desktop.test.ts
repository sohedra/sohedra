import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { answered, byId, drawDesktop, isShown } from "../../kit/kit-accordion.js";
import { startDesktop } from "../../kit/kit-focus.js";
import AccordionOwnParts from "./fixtures/accordion-own-parts.svelte";

describe("Accordion.Trigger on a desktop", () => {
	it.each(["Enter", " "])("opens and closes with %j, and keeps the focus", async (key) => {
		const { log, desktop } = await drawDesktop();
		await desktop.press(key);
		expect([answered(), log]).toEqual([
			["shipping"],
			["open shipping", "[shipping] trigger-press"],
		]);
		await desktop.press(key);
		expect([answered(), desktop.focused]).toEqual([[], "shipping-trigger"]);
	});

	it("opens with a click", async () => {
		const { desktop, log } = await drawDesktop();
		await desktop.click(byId("returns-trigger"));
		expect([answered(), log]).toEqual([["returns"], ["open returns", "[returns] trigger-press"]]);
	});

	it("opens once for a key that is held", async () => {
		const { desktop } = await drawDesktop();
		await desktop.press("Enter");
		await desktop.press("Enter", { repeat: true });
		expect(answered()).toEqual(["shipping"]);
	});

	it("tells of the key that opened it", async () => {
		const keys: string[] = [];
		const { desktop } = await drawDesktop({
			onValueChange: (_value, { event }) => void keys.push((event as { key: string }).key),
		});
		await desktop.press("Enter");
		expect(keys).toEqual(["Enter"]);
	});

	it("stays as it is for a key that the app prevents", async () => {
		const { desktop } = await drawDesktop({
			trigger: { ontap: (event) => event.preventSohedraHandler() },
		});
		await desktop.press("Enter");
		expect(answered()).toEqual([]);
	});

	it.each(["ArrowDown", "ArrowUp", "Home", "End"])(
		"leaves %s to the page, which moves no focus",
		async (key) => {
			const { desktop } = await drawDesktop({ defaultValue: ["shipping"] });
			await desktop.press(key);
			expect([answered(), desktop.focused]).toEqual([["shipping"], "shipping-trigger"]);
		},
	);

	it("takes no focus while it is disabled", async () => {
		const { desktop, rerender } = await drawDesktop({ items: { returns: { disabled: true } } });
		await desktop.focus(byId("returns-trigger"));
		expect(desktop.focused).toBe("shipping-trigger");
		await rerender({ items: {} });
		await desktop.focus(byId("returns-trigger"));
		expect(desktop.focused).toBe("returns-trigger");
	});

	it("leaves the keys of the controls in it and in its panel to them", async () => {
		const log: string[] = [];
		await render(AccordionOwnParts, { systemInfo: { platform: "macOS" }, props: { log } });
		const desktop = startDesktop();
		await desktop.focus(byId("copy"));
		await desktop.press("Enter");
		await desktop.focus(byId("note"));
		await desktop.type("a b");
		await desktop.press("Enter");
		await desktop.focus(byId("print"));
		await desktop.press(" ");
		expect([log, byId("note").text]).toEqual([["copy", "print"], "a b"]);
		expect([isShown("order-panel"), isShown("invoice-panel")]).toEqual([true, false]);
	});
});
