import { fireEvent, render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import { drawPhone } from "../../kit/kit-checkbox.js";
import { byId, classesOf, isShown, tap } from "../../kit/kit-screen.js";
import CheckboxOrphan from "./fixtures/checkbox-orphan.svelte";

describe("Checkbox.Indicator", () => {
	it("is there while the checkbox is ticked or mixed", async () => {
		const { rerender } = await drawPhone();
		expect(isShown("mark")).toBe(false);
		await tap("checkbox");
		expect(byId("mark").text).toBe("x");
		await tap("checkbox");
		await expect.poll(() => isShown("mark")).toBe(false);
		await rerender({ indeterminate: true });
		expect(byId("mark").text).toBe("-");
	});

	it("goes once it has animated out, unless the checkbox is ticked again before", async () => {
		await drawPhone({ defaultChecked: true });
		startTransitions();
		await tap("checkbox");
		expect(classesOf("mark")).toEqual(expect.arrayContaining(["ui-ending-style", "ui-unchecked"]));
		await tap("checkbox");
		await fireEvent(byId("mark"), "transitionend");
		await expect.poll(() => classesOf("mark")).not.toContain("ui-ending-style");
		await tap("checkbox");
		await fireEvent(byId("mark"), "transitionend");
		await expect.poll(() => isShown("mark")).toBe(false);
	});

	it("comes in from its starting style", async () => {
		const seen: unknown[] = [];
		const follow = ({ transitionStatus }: { transitionStatus?: string | undefined }) => {
			seen.push(transitionStatus);
			return "mark";
		};
		await drawPhone({ indicator: { class: follow } });
		await tap("checkbox");
		expect([seen[0], seen.at(-1)]).toEqual(["starting", undefined]);
	});

	it("stays while it is empty with `keepMounted`", async () => {
		await drawPhone({ indicator: { keepMounted: true } });
		expect(classesOf("mark")).toContain("ui-unchecked");
		await tap("checkbox");
		expect(classesOf("mark")).toContain("ui-checked");
	});

	it("names Checkbox.Root in its error outside one", async () => {
		await expect(render(CheckboxOrphan)).rejects.toThrow(
			"<Checkbox.Indicator> must be placed within <Checkbox.Root>",
		);
	});
});
