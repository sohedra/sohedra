// Select.ItemIndicator: mounted only while its item is selected, or kept mounted as one element that
// shows the selection and settles out of its exit transition.

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import SelectDemo from "./fixtures/select-demo.svelte";

const AB = [
	{ value: "a", label: "a" },
	{ value: "b", label: "b" },
];

const option = (name: string) => page.getByRole("option", { name, exact: true });
/** The indicator of item a. */
const indicator = () => option("a").getByTestId("indicator");

describe("Select.ItemIndicator", () => {
	it("settles out of its transition state after the item is deselected", async () => {
		await render(SelectDemo, {
			rootProps: { multiple: true, defaultOpen: true, defaultValue: ["a"] },
			indicatorProps: { keepMounted: true },
			items: AB,
		});
		await expect.element(indicator()).toHaveAttribute("data-selected");

		await userEvent.click(option("a"));

		await expect.element(indicator()).not.toHaveAttribute("data-selected");
		// A kept-mounted indicator isn't left showing an exit transition.
		await expect.element(indicator()).not.toHaveAttribute("data-ending-style");
	});

	it("mounts only while its item is selected when keepMounted is false", async () => {
		const screen = await render(SelectDemo, {
			value: "b",
			open: true,
			indicatorProps: {},
			items: AB,
		});
		await expect.element(option("a")).toBeVisible();
		expect(indicator().query()).toBe(null);

		await screen.rerender({ value: "a" });
		await expect.element(indicator()).toHaveAttribute("data-selected");
		await expect.element(indicator()).toHaveAttribute("aria-hidden", "true");
		await expect.element(indicator()).not.toHaveAttribute("selected");

		await screen.rerender({ value: "b" });
		await expect.poll(() => indicator().query()).toBe(null);

		await screen.rerender({ value: "a" });
		await expect.element(indicator()).toHaveAttribute("data-selected");
	});

	it("keeps one element across selection changes when kept mounted", async () => {
		const screen = await render(SelectDemo, {
			value: "b",
			open: true,
			indicatorProps: { keepMounted: true },
			items: AB,
		});
		const element = indicator().element();
		await expect.element(indicator()).not.toHaveAttribute("data-selected");

		await screen.rerender({ value: "a" });
		await expect.element(indicator()).toHaveAttribute("data-selected");
		expect(indicator().element()).toBe(element);

		await screen.rerender({ value: "b" });
		await expect.element(indicator()).not.toHaveAttribute("data-selected");
		expect(indicator().element()).toBe(element);
		await expect.element(indicator()).not.toHaveAttribute("data-ending-style");

		await screen.rerender({ value: "a" });
		await expect.element(indicator()).toHaveAttribute("data-selected");
		expect(indicator().element()).toBe(element);
	});
});
