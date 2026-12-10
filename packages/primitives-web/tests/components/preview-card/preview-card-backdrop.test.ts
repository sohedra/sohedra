// PreviewCard.Backdrop: it lets pointer input through to the page.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import PreviewCardDemo from "./fixtures/preview-card-demo.svelte";

describe("PreviewCard.Backdrop", () => {
	it("sets `pointer-events: none` style", async () => {
		await render(PreviewCardDemo, {
			trigger: "Open",
			triggerProps: { delay: 0, closeDelay: 0 },
			backdropProps: {},
		});

		await userEvent.hover(page.getByText("Open", { exact: true }));

		await expect
			.poll(() => (page.getByTestId("backdrop").query() as HTMLElement | null)?.style.pointerEvents)
			.toBe("none");
	});
});
