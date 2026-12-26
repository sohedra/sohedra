// Toggle on Lynx: a tap turns it on and off through its binding, and a screen reader hears which; a
// disabled one and a canceled change keep it as it was.
import { render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import ToggleDemo from "./fixtures/toggle-demo.svelte";

describe("Toggle", () => {
	it("turns on and off, and says so to its binding and to assistive technology", async () => {
		await render(ToggleDemo);
		const toggle = screen.getByTestId("toggle");
		expect(toggle.attribute("accessibility-traits")).toBe("button");
		await userEvent.tap(toggle);
		expect(screen.getByTestId("state")).toHaveTextContent("bold");
		expect(toggle.attribute("accessibility-traits")).toBe("button,selected");
		await userEvent.tap(toggle);
		expect(screen.getByTestId("state")).toHaveTextContent("plain");
	});

	it.each([{ disabled: true }, { refuses: true }])("stays as it was with %o", async (props) => {
		await render(ToggleDemo, { props });
		await userEvent.tap(screen.getByTestId("toggle"));
		expect(screen.getByTestId("state")).toHaveTextContent("plain");
	});
});
