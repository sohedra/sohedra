// Fieldset.Root on Lynx: disabling it disables the controls in it; its legend is a heading.
import { render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import FieldsetDemo from "./fixtures/fieldset-demo.svelte";

describe("Fieldset.Root", () => {
	it("disables its controls", async () => {
		const { rerender } = await render(FieldsetDemo, { props: { disabled: true } });
		await userEvent.tap(screen.getByTestId("switch"));
		expect(screen.getByTestId("switch-state").text).toBe("off");
		expect(screen.getByTestId("input").attribute("disabled")).toBe(true);
		await rerender({ disabled: false });
		await userEvent.tap(screen.getByTestId("switch"));
		expect(screen.getByTestId("switch-state").text).toBe("on");
	});

	it("has a legend that is read as a heading", async () => {
		await render(FieldsetDemo);
		expect(screen.getByTestId("legend").attribute("accessibility-traits")).toBe("header");
	});
});
