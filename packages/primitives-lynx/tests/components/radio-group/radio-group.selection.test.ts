// RadioGroup on Lynx: a tap selects one radio, on a desktop an arrow moves and selects; a form is sent
// the selected one, and a required group without one blocks it.
import { fireEvent, hostApp, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import RadioGroupDemo from "./fixtures/radio-group-demo.svelte";

const tap = (id: string) => userEvent.tap(screen.getByTestId(id));
const text = (id: string) => screen.getByTestId(id).text;

describe("RadioGroup", () => {
	it("selects the radio that is tapped, by its label too, and keeps it selected", async () => {
		await render(RadioGroupDemo);
		await tap("medium");
		await tap("medium");
		expect(text("value")).toBe("medium");
		expect(screen.getByTestId("medium").attribute("accessibility-traits")).toBe("button,selected");
		await tap("large-label");
		expect(text("value")).toBe("large");
		await expect.poll(() => screen.queryByTestId("medium-mark")).toBeNull();
		await tap("group-label");
		expect(text("value")).toBe("large");
	});

	it("touches its field once a phone's tap is over", async () => {
		await render(RadioGroupDemo);
		expect(text("field-state")).toBe("untouched unfocused");
		await tap("small");
		await expect.poll(() => text("field-state")).toBe("touched unfocused");
	});

	it("blocks its form until one is selected, when it must be", async () => {
		await render(RadioGroupDemo, { props: { required: true } });
		await tap("submit");
		expect([text("missing"), text("sent")]).toEqual(["Choose one", "nothing"]);
		await tap("small");
		await expect.poll(() => screen.queryByTestId("missing")).toBeNull();
		await tap("submit");
		expect(text("sent")).toBe('{"size":"small"}');
	});

	it("selects the radio an arrow moves to, past a disabled one", async () => {
		await render(RadioGroupDemo, {
			systemInfo: { platform: "macOS" },
			props: { value: "small", off: ["medium"] },
		});
		hostApp.answer("setFocus", (_params, element) => void fireEvent(element, "focus"));
		await fireEvent(screen.getByTestId("small"), "focus");
		await fireEvent(screen.getByTestId("small"), "keydown", { key: "ArrowDown" });
		await expect.poll(() => text("value")).toBe("large");
	});

	it("blocks its form when its value is none of its radios", async () => {
		await render(RadioGroupDemo, {
			props: { required: true, value: "medium", sizes: ["small", "large"] },
		});
		await tap("submit");
		expect([text("missing"), text("sent")]).toEqual(["Choose one", "nothing"]);
	});
});
