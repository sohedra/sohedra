// What only Svelte has in Accordion.Root: a bound `$state` array, mutated in place.

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import BoundState from "./fixtures/accordion-bound-state.svelte";

describe("Accordion.Root bound to a $state array", () => {
	const trigger = (item: string) => page.getByRole("button", { name: `Trigger ${item}` }).element();

	it("sees the bound array mutated in place after a click", async () => {
		const screen = await render(BoundState, {});

		dispatch(trigger("a"), "click");
		dispatch(page.getByText("push b", { exact: true }).element(), "click");

		expect(screen.component.getValue()).toEqual(["a", "b"]);
		expect(trigger("b")).toHaveAttribute("aria-expanded", "true");
		expect(page.getByText("Panel b", { exact: true }).element()).toHaveAttribute("data-open");
	});

	it("keeps an item pushed in place when a click changes the value", async () => {
		const screen = await render(BoundState, {});

		dispatch(trigger("a"), "click");
		dispatch(page.getByText("push b", { exact: true }).element(), "click");
		dispatch(trigger("a"), "click");

		expect(screen.component.getValue()).toEqual(["b"]);
		expect(trigger("a")).toHaveAttribute("aria-expanded", "false");
		expect(trigger("b")).toHaveAttribute("aria-expanded", "true");

		dispatch(trigger("c"), "click");
		expect(screen.component.getValue()).toEqual(["b", "c"]);
	});

	it("can push onto the empty array it wrote to an unset binding", async () => {
		const screen = await render(BoundState, {});

		expect(() => dispatch(page.getByText("push b", { exact: true }), "click")).not.toThrow();
		expect(screen.component.getValue()).toEqual(["b"]);
		expect(trigger("b")).toHaveAttribute("aria-expanded", "true");
	});

	it("sees a push onto a given array before any click", async () => {
		const screen = await render(BoundState, { initial: ["a"] });

		dispatch(page.getByText("push b", { exact: true }).element(), "click");
		dispatch(trigger("c"), "click");

		expect(screen.component.getValue()).toEqual(["a", "b", "c"]);
		expect(trigger("b")).toHaveAttribute("aria-expanded", "true");
	});
});
