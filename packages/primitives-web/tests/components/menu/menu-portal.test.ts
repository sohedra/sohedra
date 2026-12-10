// Menu.Portal: its part contract, kept mounted in a closed Root (it has no state; it resolves its
// container after mount, so the server leaves it out), and a container that arrives after mount.

import type { Component } from "svelte";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { Menu } from "#lib/components/menu/index.js";
import type { MenuPortalState } from "#lib/components/menu/menu-types.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import MenuClosedRootWrapper from "./fixtures/menu-closed-root-wrapper.svelte";
import MenuPortalContainer from "./fixtures/menu-portal-container.svelte";

const portalSetup: ConformanceSetup<MenuPortalState> = {
	part: Menu.Portal as Component<Record<string, unknown>>,
	wrapper: MenuClosedRootWrapper as Component<ConformanceWrapperProps>,
	props: { keepMounted: true },
	defaultTag: "div",
	server: {
		part: {
			url: new URL("../../../src/components/menu/index.ts", import.meta.url).href,
			name: "Menu.Portal",
		},
		wrapper: {
			url: new URL("./fixtures/menu-closed-root-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	clientOnly: true,
};

describeConformance("Menu.Portal", () => portalSetup);

describe("Menu.Portal", () => {
	describe("prop: container", () => {
		it.each([
			{ controlled: false, keepMounted: false },
			{ controlled: true, keepMounted: false },
			{ controlled: false, keepMounted: true },
		])(
			"mounts and focuses an initially open menu inside an ancestor container (controlled=$controlled, keepMounted=$keepMounted)",
			async ({ controlled, keepMounted }) => {
				await render(MenuPortalContainer, {
					open: controlled ? true : undefined,
					defaultOpen: !controlled,
					keepMounted,
				});

				const container = page.getByTestId("container");
				await expect.element(container.getByTestId("portal")).toBeInTheDocument();
				await expect.element(container.getByRole("menu")).toBeInTheDocument();
				await expect.element(page.getByRole("menu")).toHaveFocus();
			},
		);

		it("keeps a closed menu inside an ancestor container when opening", async () => {
			const screen = await render(MenuPortalContainer, {
				open: false,
				keepMounted: true,
			});
			const container = page.getByTestId("container");
			const popup = page.getByTestId("popup");
			await expect.element(container).toContainElement(popup.element());
			expect(page.getByRole("menu").query()).toBeNull();

			await screen.rerender({ open: true });

			await expect.element(page.getByRole("menu")).toBeInTheDocument();
			expect(page.getByRole("menu").element()).toBe(popup.element());
			expect(container.element()).toContainElement(popup.element());
		});
	});
});
