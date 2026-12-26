// Checkbox.Root on Lynx: a tap ticks and unticks it, its label's too, and a screen reader hears which;
// a required one blocks its form.
import { fireEvent, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import CheckboxDemo from "./fixtures/checkbox-demo.svelte";

const checkbox = () => screen.getByTestId("checkbox");
const state = () => screen.getByTestId("state").text;

describe("Checkbox.Root", () => {
	it("is ticked by a tap on it or on its label, once each", async () => {
		await render(CheckboxDemo);
		expect(checkbox().attribute("accessibility-traits")).toBe("button");
		await userEvent.tap(checkbox());
		expect(state()).toBe("on nothing");
		expect(checkbox().attribute("accessibility-traits")).toBe("button,selected");
		await userEvent.tap(screen.getByTestId("label"));
		expect(state()).toBe("off nothing");
	});

	it("is neither on nor off while it is mixed", async () => {
		await render(CheckboxDemo, { props: { checked: true, indeterminate: true } });
		expect(checkbox().attribute("accessibility-traits")).toBe("button");
		expect(checkbox().attribute("class")).toContain("ui-indeterminate");
		expect(checkbox().attribute("class")).not.toContain("ui-checked");
	});

	it("submits its form on Enter on a desktop, once it is ticked if it must be", async () => {
		await render(CheckboxDemo, { systemInfo: { platform: "macOS" }, props: { required: true } });
		const press = (key: string) => fireEvent(checkbox(), "keydown", { key });
		await press("Enter");
		expect(screen.getByTestId("missing").text).toBe("Accept them");
		await press(" ");
		await press("Enter");
		expect(state()).toBe('on {"terms":true}');
	});

	it.each([{ disabled: true }, { readOnly: true }])("stays as it is with %o", async (props) => {
		await render(CheckboxDemo, { props });
		await userEvent.tap(checkbox());
		expect(state()).toBe("off nothing");
	});
});
