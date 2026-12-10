// Toolbar.Input's caret in its own text direction, in a toolbar of the other direction.

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, server, userEvent } from "vitest/browser";

import ToolbarFixture, { type ToolbarItemSpec } from "./fixtures/toolbar-demo.svelte";

describe("Toolbar.Input caret direction", () => {
	it("follows the caret of a left-to-right input in a right-to-left toolbar", async () => {
		await render(ToolbarFixture, {
			direction: "rtl",
			dir: "rtl",
			root: { orientation: "horizontal" },
			items: [
				{ kind: "button", props: { "data-testid": "before" } },
				{ kind: "input", props: { dir: "ltr", defaultValue: "abcd" } },
				{ kind: "button", props: { "data-testid": "after" } },
			],
		});
		const input = page.getByRole("textbox").element() as HTMLInputElement;
		const before = page.getByTestId("before").element();

		await userEvent.keyboard("[Tab]");
		await userEvent.keyboard(`[${"ArrowLeft"}]`);
		await expect.element(input).toHaveFocus();

		input.setSelectionRange(0, 0);
		await userEvent.keyboard(`[${"ArrowRight"}]`);
		await expect.element(input).toHaveFocus();
		expect(input.selectionStart).toBe(1);

		input.setSelectionRange(4, 4);
		await userEvent.keyboard(`[${"ArrowLeft"}]`);
		await expect.element(input).toHaveFocus();
		expect(input.selectionStart).toBe(3);

		input.setSelectionRange(4, 4);
		await userEvent.keyboard(`[${"ArrowRight"}]`);
		await expect.element(before).toHaveFocus();
	});

	// Native caret movement in mixed-direction and plaintext text is the engine's own: WebKit moves
	// it differently, before and after this behaviour alike, so these cases run in Chromium.
	it.skipIf(server.browser === "webkit").each([
		{
			name: "a textarea with paragraphs in different directions",
			direction: "rtl",
			input: { kind: "textarea", props: { dir: "auto", defaultValue: "abcd\nאבגד" } },
			boundary: 9,
			nextPosition: 8,
			outwardKey: "ArrowLeft",
			adjacentItem: "after",
		},
		{
			name: "an input with plaintext direction different from its CSS direction",
			direction: "ltr",
			input: {
				kind: "input",
				props: { dir: "rtl", style: "unicode-bidi: plaintext", defaultValue: "abcd" },
			},
			boundary: 0,
			nextPosition: 1,
			outwardKey: "ArrowLeft",
			adjacentItem: "before",
		},
	] as const)("preserves caret editing and boundary navigation for $name", async (testCase) => {
		// Testing Library does not emulate native plaintext caret direction.
		const screen = await render(ToolbarFixture, {
			direction: testCase.direction,
			dir: testCase.direction,
			root: { orientation: "horizontal" },
			items: [
				{ kind: "button", props: { "data-testid": "before" } },
				testCase.input as ToolbarItemSpec,
				{ kind: "button", props: { "data-testid": "after" } },
			],
		});
		const input = screen.getByRole("textbox").element() as HTMLInputElement | HTMLTextAreaElement;

		await userEvent.keyboard("[Tab]");
		await userEvent.keyboard(`[${testCase.direction === "rtl" ? "ArrowLeft" : "ArrowRight"}]`);
		await expect.element(input).toHaveFocus();

		input.setSelectionRange(testCase.boundary, testCase.boundary);
		await userEvent.keyboard(`{${"ArrowRight"}}`);
		await expect.element(input).toHaveFocus();
		expect(input.selectionStart).toBe(testCase.nextPosition);

		input.setSelectionRange(testCase.boundary, testCase.boundary);
		await userEvent.keyboard(`{${testCase.outwardKey}}`);
		expect(page.getByTestId(testCase.adjacentItem).element()).toHaveFocus();
	});
});
