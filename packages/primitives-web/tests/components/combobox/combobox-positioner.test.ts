// Combobox.Positioner: should not lock body scroll when controlled value={[]} triggers a re-render;
// keeps the popup on the preferred side when its capped height fits below tall content; uses the
// input when input group is absent; uses the input group when present

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render as renderComponent } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { settle } from "../../kit/kit-frames.js";
import ComboboxAnchorWidth from "./fixtures/combobox-anchor-width.svelte";
import ComboboxFixedAnchorTree from "./fixtures/combobox-fixed-anchor-tree.svelte";
import ComboboxPositionerConformance from "./fixtures/combobox-positioner-conformance.svelte";

/** Resolves in a later task (React's `enqueueTask`). */
function nextTask() {
	return new Promise<void>((resolve) => {
		const channel = new MessageChannel();
		channel.port1.onmessage = () => resolve();
		channel.port2.postMessage(null);
	});
}

describe("Combobox.Positioner", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	// Floating UI resolves within React's `act` task in upstream: wait one task as well.
	const render: typeof renderComponent = async (Component, props) => {
		const result = await renderComponent(Component, props);
		await nextTask();
		await settle();
		return {
			...result,
			async rerender(next) {
				await result.rerender(next);
				await nextTask();
				await settle();
			},
		};
	};

	it("should not lock body scroll when controlled value={[]} triggers a re-render", async () => {
		document.body.removeAttribute("style");
		document.documentElement.removeAttribute("style");

		const view = await renderComponent(ComboboxPositionerConformance, {
			root: { multiple: true, value: [] },
		});
		await view.rerender({ root: { multiple: true, value: [] } });

		// Waits for the re-render and a scroll lock's `setTimeout(0)`.
		await new Promise((resolve) => {
			setTimeout(resolve, 500);
		});

		const bodyOverflowX = document.body.style.overflowX;
		const bodyOverflowY = document.body.style.overflowY;
		const htmlOverflowX = document.documentElement.style.overflowX;
		const htmlOverflowY = document.documentElement.style.overflowY;

		document.body.removeAttribute("style");
		document.documentElement.removeAttribute("style");

		expect(bodyOverflowX).not.toBe("hidden");
		expect(bodyOverflowY).not.toBe("hidden");
		expect(htmlOverflowX).not.toBe("hidden");
		expect(htmlOverflowY).not.toBe("hidden");
	});

	it("keeps the popup on the preferred side when its capped height fits below tall content", async () => {
		const items = Array.from({ length: 40 }, (_, index) => `item-${index}`);

		// Anchor fixed near the bottom of the viewport: less room below than above, but still more
		// than the List's capped height.
		await render(ComboboxFixedAnchorTree, {
			tree: {
				items,
				keyed: true,
				rootProps: { open: true },
				positionerProps: { side: "bottom", sideOffset: 0 },
				listProps: { style: "max-height: min(80px, var(--available-height)); overflow-y: auto" },
				itemProps: { style: "height: 30px" },
			},
		});

		// The 40-item list (~1200px) overflows the room below the anchor, but the List is capped to
		// 80px, which fits: `--available-height` must be seeded before the list is measured.
		await vi.waitFor(() => {
			expect(page.getByTestId("positioner").element()).toHaveAttribute("data-side", "bottom");
		});
	});

	describe("default anchor", () => {
		it("uses the input when input group is absent", async () => {
			const triggerWidth = 240;
			let anchorWidth = 0;

			await render(ComboboxAnchorWidth, { onAnchorWidth: (width) => (anchorWidth = width) });
			const input = page.getByTestId("input").element();

			await vi.waitFor(() => {
				expect(anchorWidth).toBeCloseTo(input.getBoundingClientRect().width, 0);
			});
			expect(anchorWidth).not.toBeCloseTo(triggerWidth, 0);
		});

		it("uses the input group when present", async () => {
			const inputGroupWidth = 240;
			let anchorWidth = 0;

			await render(ComboboxAnchorWidth, {
				inputGroup: true,
				onAnchorWidth: (width) => (anchorWidth = width),
			});

			await vi.waitFor(() => {
				expect(anchorWidth).toBeCloseTo(inputGroupWidth, 0);
			});
		});
	});
});
