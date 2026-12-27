// Dialog.Popup on Lynx: what a screen reader and a style are told of it.
import { render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import DialogDemo from "./fixtures/dialog-demo.svelte";

const byId = (id: string) => screen.getByTestId(id);

describe("Dialog.Popup", () => {
	it("holds the screen reader while it is modal", async () => {
		const { rerender } = await render(DialogDemo, { props: { defaultOpen: true, modal: true } });
		expect(byId("popup").attribute("accessibility-exclusive-focus")).toBe(true);
		await rerender({ modal: false });
		expect(byId("popup").attribute("accessibility-exclusive-focus")).toBeUndefined();
	});

	it("tells its styles of a dialog open in it", async () => {
		await render(DialogDemo, { props: { defaultOpen: true } });
		expect(byId("popup").style("--nested-dialogs")).toBe("0");
		await userEvent.tap(byId("inner-trigger"));
		expect(byId("popup").style("--nested-dialogs")).toBe("1");
		expect(byId("popup").attribute("class")).toContain("ui-nested-dialog-open");
		expect(byId("inner-popup").attribute("class")).toContain("ui-nested");
	});

	it("covers the page for a modal dialog, backdrop or none", async () => {
		await render(DialogDemo, { props: { defaultOpen: true, backdrop: false, viewport: false } });
		const cover = byId("popup").parent!.children.find((each) => each !== byId("popup"))!;
		expect(cover.attribute("event-through")).toBe(false);
		await userEvent.tap(cover);
		expect(screen.queryAllByTestId("popup")).toHaveLength(0);
	});
});
