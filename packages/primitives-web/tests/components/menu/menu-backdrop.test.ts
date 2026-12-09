// Menu.Backdrop: does not start an entry phase when initially open (controlled=%s); sets
// `pointer-events: none` style on backdrop if opened by hover; does not set `pointer-events:
// none` style on backdrop if opened by click…

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { MenuBackdropState } from "#lib/components/menu/menu-types.js";

import MenuPartsBackdropHover from "./fixtures/menu-parts-backdrop-hover.svelte";
import MenuPartsBackdropRecord from "./fixtures/menu-parts-backdrop-record.svelte";

describe("Menu.Backdrop", () => {
	it.each([false, true])(
		"does not start an entry phase when initially open (controlled=%s)",
		async (controlled) => {
			const statuses = new Set<MenuBackdropState["transitionStatus"]>();

			await render(MenuPartsBackdropRecord, {
				controlled,
				onState: (state: MenuBackdropState) => statuses.add(state.transitionStatus),
			});

			expect(statuses).toEqual(new Set([undefined]));
		},
	);

	it("sets `pointer-events: none` style on backdrop if opened by hover", async () => {
		await render(MenuPartsBackdropHover, { openOnHover: true });

		await userEvent.hover(page.getByText("Open", { exact: true }).element());

		expect(page.getByTestId("backdrop").element().style.pointerEvents).toBe("none");
	});

	it("does not set `pointer-events: none` style on backdrop if opened by click", async () => {
		await render(MenuPartsBackdropHover);

		await userEvent.click(page.getByText("Open", { exact: true }).element());

		await vi.waitFor(() => {
			expect(page.getByTestId("backdrop").element().style.pointerEvents).not.toBe("none");
		});
	});
});
