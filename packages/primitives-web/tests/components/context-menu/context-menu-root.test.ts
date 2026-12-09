// ContextMenu.Root: ignores context menu mouseup on non-Mac platforms

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import type * as UserAgent from "#lib/foundation/kernel/kernel-user-agent.js";

import { dispatch } from "../../kit/kit-events.js";
import { useFakeTime } from "../../kit/kit-time.js";
import ContextMenuDemo from "./fixtures/context-menu-demo.svelte";

vi.mock("#lib/foundation/kernel/kernel-user-agent.js", async (importOriginal) => {
	const actual = await importOriginal<typeof UserAgent>();
	return {
		userAgent: {
			...actual.userAgent,
			os: { ...actual.userAgent.os, mac: false, apple: false },
		},
	};
});

describe("<ContextMenu.Root /> (non-Mac)", () => {
	describe("interactions", () => {
		useFakeTime();

		it("ignores context menu mouseup on non-Mac platforms", async () => {
			const onOpenChange = vi.fn();

			await render(ContextMenuDemo, {
				rootProps: { onOpenChange },
				positionerProps: { alignOffset: 0 },
				withItem: true,
			});

			dispatch(page.getByTestId("trigger").element(), "contextmenu", {
				clientX: 12,
				clientY: 12,
				button: 2,
			});

			await vi.waitFor(() => page.getByTestId("popup").element());

			dispatch(document.body, "pointermove", { clientX: 24, clientY: 24 });
			dispatch(page.getByTestId("item").element(), "mouseup", {
				button: 2,
				clientX: 24,
				clientY: 24,
			});

			await vi.waitFor(() => {
				expect(page.getByTestId("popup").query()).not.toBe(null);
			});

			expect(onOpenChange.mock.calls.length).toBe(1);
		});
	});
});
