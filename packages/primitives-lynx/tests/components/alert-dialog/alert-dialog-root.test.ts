// AlertDialog.Root: always modal, and no press beside it closes it.
import { fireEvent, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import AlertDialogDemo from "./fixtures/alert-dialog-demo.svelte";

/** The demo, what it heard, and a finger on it. */
async function draw(props: Record<string, unknown> = {}) {
	const log: string[] = [];
	await render(AlertDialogDemo, { props: { log, ...props } });
	return {
		log,
		press: (id: string) => userEvent.tap(screen.getByTestId(id)),
		/** Android's Back, which it asks a layer with. */
		back: async () => {
			let layer = screen.getByTestId("popup");
			while (layer.tag !== "overlay") layer = layer.parent!;
			await fireEvent(layer, "requestclose");
		},
		isShown: (id: string) => screen.queryAllByTestId(id).length > 0,
	};
}

describe("AlertDialog.Root", () => {
	it("opens from its trigger, and closes from its Close or Back", async () => {
		const { log, press, back, isShown } = await draw();
		await press("trigger");
		await press("close");
		expect(isShown("popup")).toBe(false);
		await press("trigger");
		await back();
		expect(log).toEqual([
			"true:trigger-press",
			"false:close-press",
			"true:trigger-press",
			"false:escape-key",
		]);
	});

	it.each(["backdrop", "viewport"])("stays open on a press on its %s", async (id) => {
		const { log, press, isShown } = await draw({ defaultOpen: true });
		await press(id);
		expect(log).toEqual([]);
		expect(isShown("popup")).toBe(true);
	});
});
