import { fireEvent, render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import { drawPhone } from "../../kit/kit-radio-group.js";
import { byId, classesOf, isShown, tap } from "../../kit/kit-screen.js";
import RadioOrphan from "./fixtures/radio-orphan.svelte";

const dots = () => ["small", "medium", "large"].filter((id) => isShown(`${id}-dot`));

describe("Radio.Indicator", () => {
	it("is on the chosen radio alone", async () => {
		await drawPhone({ defaultValue: "small" });
		expect(dots()).toEqual(["small"]);
		await tap("large");
		await expect.poll(dots).toEqual(["large"]);
	});

	it("goes from the last one once it has animated out", async () => {
		await drawPhone({ defaultValue: "small" });
		startTransitions();
		await tap("large");
		expect(dots()).toEqual(["small", "large"]);
		expect(classesOf("small-dot")).toEqual(
			expect.arrayContaining(["ui-ending-style", "ui-unchecked"]),
		);
		await fireEvent(byId("small-dot"), "transitionend");
		await expect.poll(dots).toEqual(["large"]);
	});

	it("comes in from its starting style", async () => {
		const seen: unknown[] = [];
		const follow = ({ transitionStatus }: { transitionStatus?: string | undefined }) => {
			seen.push(transitionStatus);
			return "dot";
		};
		await drawPhone({ indicator: { class: follow } });
		await tap("small");
		expect([seen[0], seen.at(-1)]).toEqual(["starting", undefined]);
	});

	it("stays on each radio with `keepMounted`", async () => {
		await drawPhone({ indicator: { keepMounted: true }, defaultValue: "small" });
		expect(dots()).toHaveLength(3);
		expect(classesOf("small-dot")).toContain("ui-checked");
		expect(classesOf("large-dot")).toContain("ui-unchecked");
	});

	it("names Radio.Root in its error outside one", async () => {
		await expect(render(RadioOrphan, { props: { part: "Indicator" } })).rejects.toThrow(
			"<Radio.Indicator> must be placed within <Radio.Root>",
		);
	});
});
