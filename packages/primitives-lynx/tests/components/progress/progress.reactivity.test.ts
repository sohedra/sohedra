// Progress on Lynx: the indicator's width and the text follow the value, and a screen reader hears it.
import { render, screen } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import ProgressDemo from "./fixtures/progress-demo.svelte";

const root = () => screen.getByTestId("root");
const width = () => screen.getByTestId("indicator").style("width");

describe("Progress", () => {
	it("follows its value", async () => {
		const { rerender } = await render(ProgressDemo, { props: { value: 40 } });
		expect(width()).toBe("40%");
		expect(screen.getByTestId("value")).toHaveTextContent("40%");
		expect(root().attribute("accessibility-value")).toBe("40%");
		await rerender({ value: 250 });
		expect(width()).toBe("100%");
	});

	it("shows the value in its range, as `format` says", async () => {
		const format = { minimumFractionDigits: 1 };
		await render(ProgressDemo, { props: { value: 5, min: 0, max: 20, format } });
		expect(width()).toBe("25%");
		expect(screen.getByTestId("value")).toHaveTextContent("5.0");
	});

	it("has no width, text or words of its own while it is indeterminate", async () => {
		const { rerender } = await render(ProgressDemo, {
			props: { value: null, getAriaValueText: undefined as (() => string) | undefined },
		});
		expect(width()).toBeUndefined();
		expect(screen.getByTestId("value").text).toBe("");
		expect(root().attribute("accessibility-role-description")).toBe("progressbar");
		expect(root().attribute("accessibility-value")).toBeUndefined();
		await rerender({ getAriaValueText: () => "Yükleniyor" });
		expect(root().attribute("accessibility-value")).toBe("Yükleniyor");
	});
});
