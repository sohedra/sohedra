import { fireEvent, render, userEvent } from "@sohedra/svelte-lynx/testing";
import { expect, it } from "vitest";

import { byId, classesOf } from "../../kit/kit-screen.js";
import InputAlone from "./fixtures/input-alone.svelte";

it("An Input outside a field keeps its text, tells of it, and submits its form", async () => {
	const log: string[] = [];
	const { rerender } = await render(InputAlone, {
		props: { log, defaultValue: "a", disabled: false },
	});
	await userEvent.type(byId("input"), "b");
	await fireEvent(byId("input"), "confirm", { value: "ab" });
	expect([byId("input").text, log]).toEqual(["ab", ["ab none", "submit {}"]]);
	expect(classesOf("input")).toEqual([""]);
	await rerender({ disabled: true });
	expect(byId("input").attribute("disabled")).toBe(true);
	expect(classesOf("input")).toEqual(["ui-disabled"]);
});
