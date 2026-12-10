// ContextMenu.Root focus: returns focus to the focused surface when closing with Shift+Tab; returns
// focus to the focused surface when closing with Tab

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type * as UserAgent from "#lib/foundation/kernel/kernel-user-agent.js";

import { dispatch } from "../../kit/kit-events.js";
import { tabTo } from "../../kit/kit-keyboard.js";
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
	it("returns focus to the focused surface when closing with Shift+Tab", async () => {
		await render(ContextMenuDemo, { triggerAsButton: true, withItem: true });

		const surface = page.getByRole("button", { name: "Surface" }).element();
		// WebKit's Tab skips buttons: `tabTo` stands for it.
		tabTo(surface);
		expect(surface).toHaveFocus();
		dispatch(surface, "contextmenu", { clientX: 20, clientY: 20, button: 2 });
		await vi.waitFor(() => {
			expect(page.getByRole("menu").element()).toHaveFocus();
		});

		await userEvent.tab({ shift: true });
		await vi.waitFor(() => {
			expect(page.getByRole("menu").query()).toBe(null);
		});
		expect(surface).toHaveFocus();
	});
});

describe("<ContextMenu.Root /> closing on Tab", () => {
	it("returns focus to the focused surface when closing with Tab", async () => {
		await render(ContextMenuDemo, { triggerAsButton: true, withItem: true });

		const surface = page.getByRole("button", { name: "Surface" }).element();
		// WebKit's Tab skips buttons: `tabTo` stands for it.
		tabTo(surface);
		expect(surface).toHaveFocus();
		dispatch(surface, "contextmenu", { clientX: 20, clientY: 20, button: 2 });
		await vi.waitFor(() => {
			expect(page.getByRole("menu").element()).toHaveFocus();
		});

		await userEvent.tab();
		await vi.waitFor(() => {
			expect(page.getByRole("menu").query()).toBe(null);
		});
		expect(surface).toHaveFocus();
	});
});
