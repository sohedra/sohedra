import { describe, expect, it } from "vitest";

import { drawScreen } from "../../kit/kit-screen.svelte.js";
import DirectionProviderNested from "./fixtures/direction-provider-nested.svelte";
import DirectionProviderParts from "./fixtures/direction-provider-parts.svelte";

describe("DirectionProvider", () => {
	it("tells what is in it the direction, also in a popup, as it changes", async () => {
		const { props, act, linesOf } = await drawScreen(DirectionProviderNested, {
			outer: "rtl",
			inner: "ltr",
		});
		const read = () => ["outside", "outer", "inner", "popup"].map((id) => linesOf(id)?.join());
		expect(read()).toEqual(["ltr", "rtl", "ltr", "rtl"]);
		props.inner = "rtl";
		props.outer = "ltr";
		await act();
		expect(read()).toEqual(["ltr", "ltr", "rtl", "ltr"]);
		props.outer = undefined;
		props.inner = undefined;
		await act();
		expect(read()).toEqual(["ltr", "ltr", "ltr", "ltr"]);
	});

	it("turns tabs around: their order, their arrows and their indicator", async () => {
		const { screen, focus, press, focused, props, act } = await drawScreen(DirectionProviderParts, {
			direction: "rtl",
		});
		expect(screen().slice(0, 2)).toEqual(["  Two One", "      ^^^"]);
		await focus("one");
		await press("Left");
		expect(focused()).toBe("two");
		await press("Right");
		props.direction = "ltr";
		await act();
		expect(screen().slice(0, 2)).toEqual(["One Two", "^^^"]);
		await press("Right");
		expect(focused()).toBe("two");
	});

	it("leaves a row the app lays out itself as it is", async () => {
		const { screen } = await drawScreen(DirectionProviderParts, {
			direction: "rtl",
			flexDirection: "row",
		});
		expect(screen()[0]).toBe("One Two");
	});

	it("places the inline end of a popup's trigger, also while it is open", async () => {
		const { screen, props, act } = await drawScreen(DirectionProviderParts, { direction: "ltr" });
		expect(screen()[2]).toBe("          Openpop");
		props.direction = "rtl";
		await act();
		expect(screen()[2]).toBe("       popOpen");
	});
});
