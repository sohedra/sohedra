// The dialog key suite, for Dialog and Drawer: a popup's navigation keys reach the page's own
// listeners, and a popup the Portal moves into a toolbar keeps them from the toolbar.

import type { Component } from "svelte";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { nextTask } from "../kit/kit-frames.js";
import { liftPopups } from "../kit/kit-style.js";
import ConformanceDialogKeys from "./fixtures/conformance-dialog-keys.svelte";

// oxlint-disable-next-line typescript/no-explicit-any -- Dialog's and Drawer's parts have unrelated prop types
type AnyComponent = Component<any>;

export interface DialogKeysConformanceSetup {
	/** The component namespace to test (Dialog or Drawer). */
	parts: {
		Root: AnyComponent;
		Trigger: AnyComponent;
		Portal: AnyComponent;
		Viewport: AnyComponent;
		Popup: AnyComponent;
	};
}

/** The keys a popup's Popup passes on to the page, and keeps from a toolbar it is moved into. */
export function describeDialogKeysConformance(
	name: string,
	setup: () => DialogKeysConformanceSetup,
): void {
	const { Root, Trigger, Portal, Viewport, Popup } = setup().parts;
	const parts = { Root, Trigger, Portal, Viewport, Popup };

	const editor = () => page.getByRole("textbox", { name: "Editor" });

	describe(`${name} dialog key conformance`, () => {
		let receivedKeys: string[];
		const recordKey = (event: KeyboardEvent) => {
			receivedKeys.push(event.key);
		};
		beforeEach(() => {
			// A page's styles put each popup above its modal backdrop.
			liftPopups();
			receivedKeys = [];
			document.addEventListener("keydown", recordKey);
		});
		afterEach(() => {
			document.removeEventListener("keydown", recordKey);
		});

		// The page's listeners are on the document: a popup the Portal places inside the app's own
		// element meets the app's listeners before them.
		it.each([
			{ where: "in the page's body", inside: false },
			{ where: "inside the app's element", inside: true },
		])(
			"lets the page's keydown listeners receive navigation keys from a popup placed $where",
			async ({ inside }) => {
				await render(ConformanceDialogKeys, { ...parts, scenario: "standalone", inside });
				await userEvent.click(editor());
				await expect.element(editor()).toHaveFocus();

				await userEvent.keyboard("{ArrowUp}{ArrowDown}{ArrowLeft}{ArrowRight}{Home}{End}");

				expect(receivedKeys).toEqual([
					"ArrowUp",
					"ArrowDown",
					"ArrowLeft",
					"ArrowRight",
					"Home",
					"End",
				]);
			},
		);

		it.each([
			{ where: "outside", inside: false, expectedKeys: ["ArrowRight", "a"] },
			{ where: "inside", inside: true, expectedKeys: ["a"] },
		])(
			"keeps focus in a popup the Portal places $where the toolbar",
			async ({ inside, expectedKeys }) => {
				await render(ConformanceDialogKeys, { ...parts, scenario: "toolbar", inside });
				await userEvent.click(page.getByRole("button", { name: "Open" }));
				await userEvent.click(editor());
				await expect.element(editor()).toHaveFocus();
				expect(page.getByRole("toolbar").element().contains(editor().element())).toBe(inside);

				await userEvent.keyboard("{ArrowRight}a");
				await nextTask();

				await expect.element(editor()).toHaveFocus();
				expect(receivedKeys).toEqual(expectedKeys);
			},
		);
	});
}
