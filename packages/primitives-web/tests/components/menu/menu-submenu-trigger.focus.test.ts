// <Menu.SubmenuTrigger /> with VoiceOver: omits the expanded state when the submenu is opened
// with ArrowRight; omits the expanded state when the submenu is opened with Enter; keeps the
// expanded state when the submenu is opened with a pointer…

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type * as UserAgent from "#lib/foundation/kernel/kernel-user-agent.js";

import MenuSubmenuTestMenu from "./fixtures/menu-submenu-test-menu.svelte";

vi.mock("#lib/foundation/kernel/kernel-user-agent.js", async (importOriginal) => {
	const actual = await importOriginal<typeof UserAgent>();

	return {
		userAgent: {
			...actual.userAgent,
			screenReader: { ...actual.userAgent.screenReader, voiceOver: true },
		},
	};
});

const testMenu = {
	triggerLabel: "Open menu",
	submenuItems: ["Alpha", "Beta"],
};

describe("<Menu.SubmenuTrigger /> with VoiceOver", () => {
	it("omits the expanded state when the submenu is opened with ArrowRight", async () => {
		await render(MenuSubmenuTestMenu, testMenu);

		await userEvent.keyboard("[Tab]");
		await userEvent.keyboard("[Enter]");

		const submenuTrigger = await vi.waitFor(() =>
			page.getByRole("menuitem", { name: "More" }).element(),
		);
		await vi.waitFor(() => {
			expect(submenuTrigger).toHaveFocus();
		});
		expect(submenuTrigger).toHaveAttribute("aria-expanded", "false");

		await userEvent.keyboard("[ArrowRight]");

		await vi.waitFor(() => page.getByTestId("submenu").element());
		// Focus moves into the submenu; this is the announcement VoiceOver must not talk over.
		await vi.waitFor(() => {
			expect(page.getByRole("menuitem", { name: "Alpha" }).element()).toHaveFocus();
		});

		expect(submenuTrigger).not.toHaveAttribute("aria-expanded");
		// The submenu is still discoverable through `aria-haspopup`.
		expect(submenuTrigger).toHaveAttribute("aria-haspopup", "menu");
	});

	it("omits the expanded state when the submenu is opened with Enter", async () => {
		await render(MenuSubmenuTestMenu, testMenu);

		await userEvent.keyboard("[Tab]");
		await userEvent.keyboard("[Enter]");

		const submenuTrigger = await vi.waitFor(() =>
			page.getByRole("menuitem", { name: "More" }).element(),
		);
		await vi.waitFor(() => {
			expect(submenuTrigger).toHaveFocus();
		});

		await userEvent.keyboard("[Enter]");

		await vi.waitFor(() => page.getByTestId("submenu").element());
		await vi.waitFor(() => {
			expect(page.getByRole("menuitem", { name: "Alpha" }).element()).toHaveFocus();
		});

		expect(submenuTrigger).not.toHaveAttribute("aria-expanded");
	});

	it("keeps the expanded state when the submenu is opened with a pointer", async () => {
		await render(MenuSubmenuTestMenu, testMenu);

		await userEvent.click(page.getByRole("button", { name: "Open menu" }).element());

		const submenuTrigger = await vi.waitFor(() =>
			page.getByRole("menuitem", { name: "More" }).element(),
		);
		await userEvent.click(submenuTrigger);

		await vi.waitFor(() => page.getByTestId("submenu").element());

		// Focus stays on the trigger, so there is no item announcement to talk over.
		expect(submenuTrigger).toHaveAttribute("aria-expanded", "true");
	});
});
