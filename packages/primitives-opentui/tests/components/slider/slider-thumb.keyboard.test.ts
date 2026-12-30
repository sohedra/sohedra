import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import { describe, expect, it } from "vitest";

import type { KeyName } from "../../kit/kit-screen.svelte.js";
import { type AppProps, drawSlider } from "../../kit/kit-slider.js";

const two = { defaultValue: [20, 60], thumbs: [{}, {}] };

/** The slider with focus on its first thumb. */
async function draw(props: AppProps = {}) {
	const slider = await drawSlider({ defaultValue: 50, ...props });
	await slider.focus("thumb 0");
	return slider;
}

describe("Slider.Thumb", () => {
	it.each<{ name: string; props: AppProps; up: KeyName[]; down: KeyName[] }>([
		{ name: "from left to right", props: {}, up: ["Right", "Up"], down: ["Left", "Down"] },
		{
			name: "from right to left",
			props: { direction: "rtl" },
			up: ["Left", "Up"],
			down: ["Right", "Down"],
		},
		{
			name: "from bottom to top",
			props: { orientation: "vertical" },
			up: ["Right", "Up"],
			down: ["Left", "Down"],
		},
	])("steps with the arrows of a slider that runs $name", async ({ props, up, down }) => {
		const { press, shown } = await draw(props);
		const seen: (string | undefined)[] = [];
		for (const key of [...up, ...down]) {
			await press(key);
			seen.push(shown());
		}
		expect(seen).toEqual(["51", "52", "51", "50"]);
	});

	it("tells the app of each step and commits it", async () => {
		const { press, told } = await draw();
		await press("Right");
		expect(told()).toEqual(["51:keyboard", "commit 51:keyboard"]);
	});

	it("takes `largeStep` with Shift and with Page Up and Page Down, to the ends", async () => {
		const { press, shown } = await draw({ largeStep: 20 });
		const seen: (string | undefined)[] = [];
		for (const act of [
			() => press("Right", { shift: true }),
			() => press("PageUp"),
			() => press("PageUp"),
			() => press("Left", { shift: true }),
			() => press("PageDown"),
		]) {
			await act();
			seen.push(shown());
		}
		expect(seen).toEqual(["70", "90", "100", "80", "60"]);
	});

	it("goes to its ends with Home and End, and commits nothing where it is already", async () => {
		const { press, shown, told } = await draw({ min: 10, max: 90 });
		await press("End");
		expect(shown()).toBe("90");
		await press("Home");
		expect(shown()).toBe("10");
		told();
		await press("Left");
		await press("Home");
		expect(told()).toEqual([]);
	});

	it("goes to the grid of its steps from a value beside it", async () => {
		const { press, shown } = await draw({ defaultValue: 0.33, max: 1, step: 0.1 });
		await press("Right");
		expect(shown()).toBe("0.4");
	});

	it("stops at its neighbors, which Home and End reach", async () => {
		const { press, focus, shown } = await draw({ ...two, minStepsBetweenValues: 5 });
		await press("End");
		expect(shown()).toBe("55 – 60");
		await press("Right");
		expect(shown()).toBe("55 – 60");
		await focus("thumb 1");
		await press("End");
		await press("Home");
		expect(shown()).toBe("55 – 60");
	});

	it("steps the value its `index` names", async () => {
		const { press, shown } = await draw({ ...two, thumbs: [{ index: 1 }, { index: 0 }] });
		await press("Right");
		expect(shown()).toBe("20 – 61");
	});

	it("is a stop for Tab, one after the other, but not while it is disabled", async () => {
		const { focus, press, focused, props, act } = await draw(two);
		await press("Tab");
		expect(focused()).toBe("thumb 1");
		await press("Tab");
		expect(focused()).toBe("note");
		props.thumbs = [{}, { disabled: true }];
		await act();
		await focus("thumb 0");
		await press("Tab");
		expect(focused()).toBe("note");
	});

	it("lets go of the keys once it is disabled", async () => {
		const { props, act, press, told, focused } = await draw();
		props.disabled = true;
		await act();
		await press("Right");
		expect(focused()).toBeNull();
		expect(told()).toEqual([]);
	});

	it.each([
		{
			how: "preventDefault",
			prevent: (key: SohedraEvent<{ preventDefault(): void }>) => key.preventDefault(),
		},
		{
			how: "preventSohedraHandler",
			prevent: (key: SohedraEvent<object>) => key.preventSohedraHandler(),
		},
	])("doesn't step for an app that calls $how", async ({ prevent }) => {
		const { press, told } = await draw({ thumbs: [{ onKeyDown: prevent }] });
		await press("Right");
		expect(told()).toEqual([]);
	});
});
