// Menu.Viewport: in a filterable menu, real focus stays on the input while the cursor moves through
// the list inside it. Its containers and morphing run in the viewport suite (menu.conformance).

import type {} from "@sohedra/primitives-core/foundation/kernel";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type * as UserAgent from "#lib/foundation/kernel/kernel-user-agent.js";

import MenuFilterRootCMenu from "./fixtures/menu-filter-root-c-menu.svelte";

vi.mock("#lib/foundation/kernel/kernel-user-agent.js", async (importOriginal) => {
	const actual = await importOriginal<typeof UserAgent>();

	return {
		userAgent: {
			...actual.userAgent,
			engine: { ...actual.userAgent.engine, webkit: false },
			screenReader: { ...actual.userAgent.screenReader, voiceOver: false },
		},
	};
});

describe("Menu.Viewport", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	describe("in a filterable menu", () => {
		it("keeps real focus on the input while the cursor moves through the list", async () => {
			await render(MenuFilterRootCMenu, {
				rootProps: { defaultOpen: true },
				viewport: true,
				items: ["Rename", "Delete"],
			});

			const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});

			await userEvent.keyboard("[ArrowDown]");

			expect(input).toHaveFocus();
			expect(input).toHaveAttribute(
				"aria-activedescendant",
				page.getByRole("menuitem", { name: "Rename" }).element().id,
			);
		});
	});
});
