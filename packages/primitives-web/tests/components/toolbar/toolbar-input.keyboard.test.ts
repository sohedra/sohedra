// Toolbar.Input's text entry while disabled: keys, IME composition and paste change nothing.

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { cdp, page, server, userEvent } from "vitest/browser";

import ToolbarFixture from "./fixtures/toolbar-demo.svelte";

describe("Toolbar.Input text entry while disabled", () => {
	it("is read-only while disabled", async () => {
		const items = (disabled: boolean) => [
			{ kind: "input" as const, props: { "data-testid": "input", disabled } },
		];
		const screen = await render(ToolbarFixture, { items: items(true) });
		const input = page.getByTestId("input").element();

		expect(input).not.toHaveAttribute("disabled");
		expect(input).toHaveAttribute("readonly");

		await screen.rerender({ items: items(false) });
		expect(input).not.toHaveAttribute("readonly");
	});

	it("keeps an explicit readonly prop when not disabled", async () => {
		await render(ToolbarFixture, {
			items: [{ kind: "input", props: { "data-testid": "input", readonly: true } }],
		});

		expect(page.getByTestId("input").element()).toHaveAttribute("readonly");
	});

	it("does not accept typed text when disabled", async () => {
		await render(ToolbarFixture, {
			items: [
				{ kind: "button", props: { "data-testid": "button" } },
				{ kind: "input", props: { disabled: true } },
			],
		});
		const button = page.getByTestId("button").element();
		const input = page.getByRole("textbox").element();

		await userEvent.keyboard("[Tab]");
		await expect.element(button).toHaveFocus();

		await userEvent.keyboard(`[${"ArrowRight"}]`);
		await expect.element(input).toHaveFocus();

		await userEvent.keyboard("abc");
		expect(input).toHaveValue("");
	});

	// Chromium's DevTools protocol drives an IME: a keydown with key code 229, then the composition
	// and its commit.
	it.skipIf(server.browser !== "chromium")("does not accept IME text when disabled", async () => {
		await render(ToolbarFixture, {
			items: [{ kind: "input", props: { "data-testid": "input", disabled: true } }],
		});
		const input = page.getByTestId("input").element() as HTMLInputElement;
		input.focus();
		await expect.element(input).toHaveFocus();

		const session = cdp();
		await session.send("Input.dispatchKeyEvent", {
			type: "rawKeyDown",
			windowsVirtualKeyCode: 229,
			nativeVirtualKeyCode: 229,
			key: "Process",
		});
		await session.send("Input.imeSetComposition", {
			text: "한",
			selectionStart: 1,
			selectionEnd: 1,
		});
		await session.send("Input.insertText", { text: "한" });
		await session.send("Input.dispatchKeyEvent", {
			type: "keyUp",
			windowsVirtualKeyCode: 229,
			nativeVirtualKeyCode: 229,
			key: "Process",
		});

		expect(input).toHaveValue("");
	});
});
