// Input on Lynx: what is typed goes through onValueChange to its binding, a refused change shows the
// old text again, and a text written from outside is no change of the user's.
import { render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import type { InputChangeEventDetails } from "../../../src/index.js";
import InputDemo from "./fixtures/input-demo.svelte";

const input = () => screen.getByTestId("input");
const value = () => screen.getByTestId("value").text;

describe("Input", () => {
	it("tells of each change, and binds the text", async () => {
		const onValueChange = vi.fn((_value: string, _details: InputChangeEventDetails) => {});
		await render(InputDemo, { props: { onValueChange } });
		await userEvent.type(input(), "abc");
		expect(onValueChange.mock.calls.map(([text]) => text)).toEqual(["a", "ab", "abc"]);
		expect(value()).toBe("abc");
		expect(input().text).toBe("abc");
	});

	it("shows the old text again when a change is refused", async () => {
		const onValueChange = (text: string, details: InputChangeEventDetails) => {
			if (text.includes("b")) details.cancel();
		};
		await render(InputDemo, { props: { onValueChange } });
		await userEvent.type(input(), "ab");
		expect(value()).toBe("a");
		expect(input().text).toBe("a");
	});

	it("shows a text written from outside without telling of a change", async () => {
		const onValueChange = vi.fn();
		const { rerender } = await render(InputDemo, { props: { value: "one", onValueChange } });
		expect(input().text).toBe("one");
		await rerender({ value: "two" });
		expect(input().text).toBe("two");
		expect(onValueChange).not.toHaveBeenCalled();
	});

	it("takes more than Lynx's own 140 characters", async () => {
		await render(InputDemo);
		expect(input().attribute("maxlength")).toBeGreaterThan(10_000);
	});
});
