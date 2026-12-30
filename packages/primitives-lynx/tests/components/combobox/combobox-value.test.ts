import { render } from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { byId, drawPhone, tap } from "../../kit/kit-combobox.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import ComboboxFont from "./fixtures/combobox-font.svelte";

holdTimers();

const FONTS = [
	{ value: "sans", label: "Sans-serif" },
	{ value: "serif", label: "Serif" },
	{ value: "mono", label: "Monospace" },
];
const shown = () => byId("value").text;

describe("Combobox.Value", () => {
	it.each([
		{ kind: "a list", items: FONTS },
		{
			kind: "groups",
			items: [
				{ label: "Plain", items: FONTS.slice(0, 1) },
				{ label: "Code", items: FONTS.slice(1) },
			],
		},
	])("shows the label that $kind gives a value, and follows it", async ({ items }) => {
		const { rerender } = await render(ComboboxFont, { props: { items, value: "sans" } });
		expect(shown()).toBe("Sans-serif");
		await rerender({ value: "mono" });
		expect(shown()).toBe("Monospace");
		await rerender({ value: "script" });
		expect(shown()).toBe("script");
	});

	it("shows several values one after the other", async () => {
		await render(ComboboxFont, {
			props: { items: FONTS, multiple: true, value: ["sans", "mono"] },
		});
		expect(shown()).toBe("Sans-serif, Monospace");
	});

	it("follows labels that change", async () => {
		const { rerender } = await render(ComboboxFont, { props: { items: FONTS, value: "serif" } });
		await rerender({ items: [{ value: "serif", label: "Old style" }] });
		expect(shown()).toBe("Old style");
	});

	it("shows a placeholder without a value, a snippet too, and none for a list's own empty item", async () => {
		const first: ComponentProps<typeof ComboboxFont> = { items: FONTS, value: null };
		const { rerender } = await render(ComboboxFont, { props: first });
		expect(shown()).toBe("Pick a font");
		await rerender({ hasStyledPlaceholder: true });
		expect([shown(), byId("placeholder").text]).toEqual(["Any font", "Any font"]);
		await rerender({ items: [{ value: null, label: "Default" }, ...FONTS] });
		expect(shown()).toBe("Default");
	});

	it("shows an empty list of values as none", async () => {
		await render(ComboboxFont, { props: { items: FONTS, multiple: true, value: [] } });
		expect(shown()).toBe("Pick a font");
	});

	it("follows what the user takes", async () => {
		await drawPhone({ isInside: true, defaultValue: "Berlin", defaultOpen: true });
		expect(shown()).toBe("Berlin");
		await tap("Athens");
		await later();
		expect(shown()).toBe("Athens");
	});
});
