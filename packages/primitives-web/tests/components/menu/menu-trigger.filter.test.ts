// Menu.Trigger filtering: moves ArrowDown from the trigger into the input and highlights the first
// item; moves a typed character from the trigger into the input; keeps focus on the trigger for
// modified keys and cross-axis arrows; lets a consumer onKeyDown cancel the relay

import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type {} from "#lib/components/menu/menu-types.js";
import type * as UserAgent from "#lib/foundation/kernel/kernel-user-agent.js";

import { settle } from "../../kit/kit-frames.js";
import MenuFilterScopingHover from "./fixtures/menu-filter-scoping-hover.svelte";

beforeEach(async () => {
	await userEvent.unhover(document.body);
});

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

describe("<Menu.FilterProvider><Menu.Root/></Menu.FilterProvider>", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	describe("trigger key relay", () => {
		async function openByHover() {
			const trigger = page.getByRole("button", { name: "Actions" }).element();
			trigger.focus();
			await settle();
			await userEvent.hover(trigger);
			const input = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter actions" }).element(),
			);
			// A hover open shows the popup without moving focus off the trigger.
			expect(trigger).toHaveFocus();
			return { trigger, input };
		}

		it("moves ArrowDown from the trigger into the input and highlights the first item", async () => {
			await render(MenuFilterScopingHover);
			const { input } = await openByHover();

			await userEvent.keyboard("[ArrowDown]");

			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});
			await vi.waitFor(() => {
				expect(input).toHaveAttribute(
					"aria-activedescendant",
					page.getByRole("menuitem", { name: "Rename" }).element().id,
				);
			});
		});

		it("moves a typed character from the trigger into the input", async () => {
			await render(MenuFilterScopingHover);
			const { input } = await openByHover();

			await userEvent.keyboard("r");

			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});
		});

		it("keeps focus on the trigger for modified keys and cross-axis arrows", async () => {
			await render(MenuFilterScopingHover);
			const { trigger, input } = await openByHover();

			await userEvent.keyboard("{Control>}r{/Control}");
			expect(trigger).toHaveFocus();

			await userEvent.keyboard("[ArrowRight]");
			expect(trigger).toHaveFocus();
			expect(input).not.toHaveAttribute("aria-activedescendant");
		});

		it("lets a consumer onKeyDown cancel the relay", async () => {
			await render(MenuFilterScopingHover, {
				deleteItem: false,
				onTriggerKeyDown(event: SohedraEvent<KeyboardEvent>) {
					if (event.key === "ArrowDown") {
						event.preventSohedraHandler();
					}
				},
			});
			const { trigger } = await openByHover();

			await userEvent.keyboard("[ArrowDown]");
			expect(trigger).toHaveFocus();
		});
	});
});
