// Combobox.Input (direction): uses Gecko RTL caret positions for Home and End

import { describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { userAgent } from "#lib/foundation/kernel/kernel-user-agent.js";

import ComboboxRtlInput from "./fixtures/combobox-rtl-input.svelte";

describe("<Combobox.Input /> in Gecko RTL", () => {
	it("uses Gecko RTL caret positions for Home and End", async () => {
		const gecko = vi.spyOn(userAgent.engine, "gecko", "get").mockReturnValue(true);

		onTestFinished(() => gecko.mockRestore());
		await render(ComboboxRtlInput, { defaultInputValue: "apple" });

		const input = page.getByRole("combobox").element() as HTMLInputElement;
		input.focus();

		await userEvent.keyboard("{Home}");
		expect(input.selectionStart).toBe(input.value.length);

		await userEvent.keyboard("{End}");
		expect(input.selectionStart).toBe(0);
	});
});
