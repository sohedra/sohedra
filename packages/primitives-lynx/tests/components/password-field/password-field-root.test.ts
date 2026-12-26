// PasswordField on Lynx: its input is the phone's own password field while the password is hidden; a
// submit hides it and a reset puts the first visibility back.
import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import type { PasswordFieldRootChangeEventDetails } from "../../../src/index.js";
import PasswordFieldDemo from "./fixtures/password-field-demo.svelte";

const input = () => screen.getByTestId("input");
const toggle = () => screen.getByTestId("toggle");
const tap = (id: string) => userEvent.tap(screen.getByTestId(id));

describe("PasswordField", () => {
	it("reveals and hides what was typed", async () => {
		await render(PasswordFieldDemo);
		await userEvent.type(input(), "hunter2");
		expect(input().attribute("type")).toBe("password");
		await tap("toggle");
		expect(input().attribute("type")).toBe("text");
		expect(input().text).toBe("hunter2");
		expect(toggle().attribute("accessibility-traits")).toBe("button,selected");
		await tap("toggle");
		expect(input().attribute("type")).toBe("password");
	});

	it("keeps the keyboard open while its toggle is pressed", async () => {
		await render(PasswordFieldDemo);
		expect(toggle().attribute("ignore-focus")).toBe(true);
	});

	it("hides the password on a submit, and shows it again on a reset if it did at first", async () => {
		const onRevealedChange = vi.fn(
			(_revealed: boolean, _details: PasswordFieldRootChangeEventDetails) => {},
		);
		await render(PasswordFieldDemo, { props: { defaultRevealed: true, onRevealedChange } });
		await tap("submit");
		expect(input().attribute("type")).toBe("password");
		await tap("reset");
		expect(input().attribute("type")).toBe("text");
		expect(onRevealedChange.mock.calls.map(([to, { reason }]) => [to, reason])).toEqual([
			[false, REASONS.formSubmit],
			[true, REASONS.formReset],
		]);
	});

	it("is left alone while it is disabled", async () => {
		await render(PasswordFieldDemo, { props: { disabled: true } });
		await tap("toggle");
		expect(input().attribute("type")).toBe("password");
		expect(input().attribute("disabled")).toBe(true);
	});
});
