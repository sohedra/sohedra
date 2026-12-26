// CheckboxGroup on Lynx: its value is what is ticked, a parent checkbox ticks all of it, and a form is
// sent the ticked ones that aren't disabled.
import { render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import CheckboxGroupDemo from "./fixtures/checkbox-group-demo.svelte";

const tap = (id: string) => userEvent.tap(screen.getByTestId(id));
const text = (id: string) => screen.getByTestId(id).text;

describe("CheckboxGroup", () => {
	it("holds the ticked values, each of which its own label ticks", async () => {
		await render(CheckboxGroupDemo);
		await tap("corn-label");
		expect(text("value")).toBe("ham+corn");
		await tap("ham");
		expect(text("value")).toBe("corn");
		await tap("group-label");
		expect(text("value")).toBe("corn");
	});

	it("ticks and unticks all of them with its parent checkbox", async () => {
		await render(CheckboxGroupDemo);
		expect(text("all")).toBe("some");
		await tap("all");
		expect([text("value"), text("all")]).toEqual(["ham+olives+corn", "all"]);
		await tap("all");
		expect([text("value"), text("all")]).toEqual(["nothing", "none"]);
	});

	it("gives a form the ticked ones that aren't disabled", async () => {
		await render(CheckboxGroupDemo, { props: { value: ["ham", "olives"], off: ["ham"] } });
		await tap("submit");
		expect(text("sent")).toBe('{"toppings":["olives"]}');
	});

	it("goes back to its default with the form", async () => {
		await render(CheckboxGroupDemo, { props: { value: undefined, defaultValue: ["corn"] } });
		await tap("olives");
		await tap("reset");
		await tap("submit");
		expect(text("sent")).toBe('{"toppings":["corn"]}');
	});
});
