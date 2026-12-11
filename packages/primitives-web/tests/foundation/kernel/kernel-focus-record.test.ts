// The web's focus record: what reads it follows focus from the first read, and it lets go of a
// focused element that left with its part, which not every browser blurs.
import { expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import { webPlatform } from "#lib/foundation/kernel/index.js";

import { settle } from "../../kit/kit-frames.js";
import FocusRecordPart from "./fixtures/kernel-focus-record-part.svelte";
import FocusRecordReader from "./fixtures/kernel-focus-record-reader.svelte";

it("follows focus in a $derived that read the record before its part attached", async () => {
	const screen = await render(FocusRecordReader);
	const button = screen.getByTestId("button");
	(button.element() as HTMLButtonElement).focus();

	await expect.element(screen.getByTestId("focused")).toHaveTextContent("BUTTON");
});

it("lets go of a focused element inside a part that leaves the document", async () => {
	const screen = await render(FocusRecordPart, { shown: true });
	const button = screen.getByTestId("inside").element() as HTMLButtonElement;
	button.focus();
	await settle();
	expect(webPlatform.focus.record.element).toBe(button);

	await screen.rerender({ shown: false });
	await settle();

	expect(button.isConnected).toBe(false);
	expect(webPlatform.focus.record.element).toBe(document.activeElement);
});
