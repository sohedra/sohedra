// ContextMenu.Root position: shifts a menu opened near the viewport; flips to the opposite side
// when side: flip is set and there is no space

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import type * as UserAgent from "#lib/foundation/kernel/kernel-user-agent.js";

import { dispatch } from "../../kit/kit-events.js";
import ContextMenuCollision from "./fixtures/context-menu-collision.svelte";
import ContextMenuDemo from "./fixtures/context-menu-demo.svelte";

vi.mock("#lib/foundation/kernel/kernel-user-agent.js", async (importOriginal) => {
	const actual = await importOriginal<typeof UserAgent>();
	return {
		userAgent: {
			...actual.userAgent,
			os: { ...actual.userAgent.os, mac: true, apple: true },
		},
	};
});

describe("ContextMenu.Root", () => {
	// Not in the suite: the shift the root context menu sets up (both axes, layout viewport).
	it("shifts a menu opened near the viewport's corner back into view without flipping", async () => {
		await render(ContextMenuDemo, {
			withItem: true,
			popupStyle: "width: 150px; height: 100px",
		});

		dispatch(page.getByTestId("trigger").element(), "contextmenu", {
			clientX: window.innerWidth - 5,
			clientY: window.innerHeight - 5,
			button: 2,
		});

		const positioner = await vi.waitFor(() => page.getByTestId("positioner").element());
		await vi.waitFor(() => {
			const rect = positioner.getBoundingClientRect();
			// Positioned near the pointer, not at the origin.
			expect(rect.left).toBeGreaterThan(window.innerWidth / 2);
			expect(rect.right).toBeLessThanOrEqual(window.innerWidth);
			expect(rect.bottom).toBeLessThanOrEqual(window.innerHeight);
		});
		expect(positioner.getAttribute("data-side")).toBe("bottom");
		expect(positioner.style.position).toBe("fixed");
	});

	describe("prop: collisionAvoidance", () => {
		it("flips to the opposite side when side: flip is set and there is no space", async () => {
			await render(ContextMenuCollision);

			const positioner = page.getByTestId("positioner").element();

			await vi.waitFor(() => {
				expect(positioner.getAttribute("data-side")).toBe("top");
			});
		});
	});
});
