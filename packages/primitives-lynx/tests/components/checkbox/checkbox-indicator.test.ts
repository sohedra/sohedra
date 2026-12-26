// Checkbox.Indicator on Lynx: there while the checkbox is ticked or mixed, and until it animated out.
import { fireEvent, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import CheckboxDemo from "./fixtures/checkbox-demo.svelte";

const indicator = () => screen.queryByTestId("indicator");

describe("Checkbox.Indicator", () => {
	it("shows while the checkbox is ticked, and goes once it has animated out", async () => {
		await render(CheckboxDemo);
		expect(indicator()).toBeNull();
		await userEvent.tap(screen.getByTestId("checkbox"));
		expect(indicator()!.text).toBe("x");
		startTransitions();
		await userEvent.tap(screen.getByTestId("checkbox"));
		expect(indicator()!.attribute("class")).toContain("ui-ending-style");
		await fireEvent(indicator()!, "transitionend");
		await expect.poll(indicator).toBeNull();
	});

	it("shows while the checkbox is mixed", async () => {
		await render(CheckboxDemo, { props: { indeterminate: true } });
		expect(indicator()!.text).toBe("-");
	});
});
