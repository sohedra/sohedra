// <Menu.RadioGroup /> with object values: checks the clicked item of an uncontrolled group;
// checks the clicked item when the value is bound to a user $state

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import RadioObjectValues, { OPTIONS } from "./fixtures/menu-radio-object-values.svelte";

describe("<Menu.RadioGroup /> with object values", () => {
	it("checks the clicked item of an uncontrolled group", async () => {
		await render(RadioObjectValues, {});

		dispatch(page.getByTestId("b").element(), "click");

		expect(page.getByTestId("b").element()).toHaveAttribute("aria-checked", "true");
		expect(page.getByTestId("a").element()).toHaveAttribute("aria-checked", "false");
	});

	it("checks the clicked item when the value is bound to a user $state", async () => {
		const { component } = await render(RadioObjectValues, { bound: true });

		dispatch(page.getByTestId("b").element(), "click");

		expect(page.getByTestId("b").element()).toHaveAttribute("aria-checked", "true");
		expect(component.getValue()).toEqual(OPTIONS[1]);

		dispatch(page.getByTestId("a").element(), "click");

		expect(page.getByTestId("a").element()).toHaveAttribute("aria-checked", "true");
		expect(page.getByTestId("b").element()).toHaveAttribute("aria-checked", "false");
	});
});
