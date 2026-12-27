// Slider.Thumb on Lynx: where it sits, what a screen reader is told, and its keys on a desktop.
import { fireEvent, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import SliderDemo from "./fixtures/slider-demo.svelte";

const byId = (id: string) => screen.getByTestId(id);
/** Where the element with `id` sits, by the styles `names`. */
const place = (id: string, ...names: string[]) => names.map((name) => byId(id).style(name));

describe("Slider.Thumb", () => {
	it("sits centered on its value, and the indicator goes to it", async () => {
		await render(SliderDemo, { props: { defaultValue: [20, 60] } });
		const centered = ["60%", "50%", "translate(-50%, -50%)"];
		expect(place("thumb-1", "left", "top", "transform")).toEqual(centered);
		expect(place("indicator", "left", "width")).toEqual(["20%", "40%"]);
	});

	it("stays inside the control with `edge`", async () => {
		await render(SliderDemo, { props: { defaultValue: 100, thumbAlignment: "edge" } });
		expect(place("thumb-0", "left", "transform")).toEqual(["100%", "translate(-100%, -50%)"]);
	});

	it("goes up from the bottom when it is vertical", async () => {
		await render(SliderDemo, { props: { defaultValue: 30, orientation: "vertical" } });
		const above = ["30%", "50%", "translate(-50%, 50%)"];
		expect(place("thumb-0", "bottom", "left", "transform")).toEqual(above);
		expect(place("indicator", "bottom", "height")).toEqual(["0%", "30%"]);
	});

	it("goes from the right in right-to-left text", async () => {
		await render(SliderDemo, { props: { defaultValue: 30, direction: "rtl" } });
		expect(place("thumb-0", "right", "transform")).toEqual(["30%", "translate(50%, -50%)"]);
		expect(place("indicator", "right", "width")).toEqual(["0%", "30%"]);
	});

	it("tells a screen reader its name and its value, in the app's words", async () => {
		const thumb = {
			getAriaLabel: (index: number) => (index === 0 ? "Least" : "Most"),
			getAriaValueText: (text: string, value: number) => `${text} of ${value}`,
		};
		const format = { style: "percent" } as const;
		await render(SliderDemo, { props: { defaultValue: [0, 1], max: 1, format, thumb } });
		expect(byId("thumb-1").attribute("accessibility-label")).toBe("Most");
		expect(byId("thumb-1").attribute("accessibility-value")).toBe("100% of 1");
		expect(byId("thumb-1").attribute("accessibility-traits")).toBe("adjustable");
	});

	it("steps with the keys of a desktop, and commits each step", async () => {
		await render(SliderDemo, { systemInfo: { platform: "macOS" }, props: { defaultValue: 50 } });
		const press = async (key: string, held = {}) => {
			await fireEvent(byId("thumb-0"), "keydown", { key, ...held });
			return byId("value").text;
		};
		expect(await press("ArrowRight")).toBe("51");
		expect(await press("ArrowDown", { shiftKey: true })).toBe("41");
		expect(await press("PageUp")).toBe("51");
		expect(await press("End")).toBe("100");
		expect(await press("Home")).toBe("0");
		expect(await press("a")).toBe("0");
	});

	it("is sent with its form, and reset with it", async () => {
		await render(SliderDemo, {
			systemInfo: { platform: "macOS" },
			props: { defaultValue: [20, 60] },
		});
		await fireEvent(byId("thumb-1"), "keydown", { key: "ArrowLeft" });
		await userEvent.tap(byId("submit"));
		expect(byId("sent").text).toBe('{"volume":[20,59]}');
		await userEvent.tap(byId("reset"));
		expect(byId("value").text).toBe("20 – 60");
	});
});
