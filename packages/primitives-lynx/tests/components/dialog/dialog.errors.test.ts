import { resetLogs } from "@sohedra/primitives-core/foundation/kernel";
import { render } from "@sohedra/svelte-lynx/testing";
import { afterEach, describe, expect, it, vi } from "vitest";

import { drawPhone } from "../../kit/kit-dialog.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import DialogOrphan from "./fixtures/dialog-orphan.svelte";

holdTimers();
afterEach(() => {
	vi.restoreAllMocks();
	resetLogs();
});

describe("A part of a dialog out of its place", () => {
	it.each(["Portal", "Backdrop", "Viewport", "Popup", "Title", "Description", "Close"] as const)(
		"Dialog.%s names Dialog.Root in its error",
		async (part) => {
			await expect(render(DialogOrphan, { props: { part } })).rejects.toThrow(
				`<Dialog.${part}> must be placed within <Dialog.Root>`,
			);
		},
	);

	it.each(["Viewport", "Popup"] as const)(
		"Dialog.%s right in the root names Dialog.Portal",
		async (part) => {
			await expect(render(DialogOrphan, { props: { part, isInRoot: true } })).rejects.toThrow(
				`<Dialog.${part}> must be placed within <Dialog.Portal>`,
			);
		},
	);

	it("Dialog.Trigger without a root asks for one or a handle", async () => {
		await expect(render(DialogOrphan, { props: { part: "Trigger" } })).rejects.toThrow(
			/<Dialog\.Trigger> must be .*<Dialog\.Root>.*handle/,
		);
	});
});

describe("A dialog's warnings in development", () => {
	it("tell that a new defaultOpen does nothing once the dialog has started", async () => {
		const warned = vi.spyOn(console, "warn").mockImplementation(() => {});
		const errored = vi.spyOn(console, "error").mockImplementation(() => {});
		const { rerender } = await drawPhone({ defaultOpen: false });
		await rerender({ defaultOpen: true });
		await later();
		const told = [...warned.mock.calls, ...errored.mock.calls].join();
		expect(told).toContain("changing the default open state of an uncontrolled Dialog");
	});
});
