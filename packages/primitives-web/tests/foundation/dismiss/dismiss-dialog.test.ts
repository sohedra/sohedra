// The dismissal's wiring through a Dialog: a cancelled press or a drag that ends on an ignored
// target isn't an outside press, and Escape with dismissal options turned off.

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import DismissDialog from "./fixtures/dismiss-dialog.svelte";

const floating = () => page.getByTestId("floating").query();

describe("useDismiss", () => {
	describe("outsidePressEvent: intentional", () => {
		it("cancelled press does not count as an outside press", async () => {
			await render(DismissDialog, { variant: "backdrop" });

			// A press whose gesture is cancelled produces no click, so it must not
			// vouch for a later press-less click.
			dispatch(document.body, "pointerdown", { pointerType: "touch" });
			dispatch(document.body, "pointercancel");
			dispatch(document.body, "click", { detail: 1 });
			expect(floating()).toBeInTheDocument();

			// A completed press still closes.
			dispatch(document.body, "pointerdown", { pointerType: "mouse" });
			dispatch(document.body, "click", { detail: 1 });
			expect(floating()).not.toBeInTheDocument();
		});

		it("drag ending on outsidePress-ignored target does not consume next outside click", async () => {
			await render(DismissDialog, { variant: "backdrop" });
			const floatingEl = page.getByTestId("floating").element();

			dispatch(floatingEl, "mousedown");
			dispatch(document.body, "mouseup", { button: 2 });

			await userEvent.click(document.body);
			expect(floating()).not.toBeInTheDocument();
		});
	});

	describe("options set to false", () => {
		it("does not dismiss with escape key", async () => {
			await render(DismissDialog, { variant: "nested" });
			dispatch(document.body, "keydown", { key: "Escape" });
			expect(page.getByTestId("outer").element()).toBeInTheDocument();
			await settle();
		});
	});
});
