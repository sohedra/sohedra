// Combobox.Status: renders only when open; removes the initial text mutation after the reset delay;
// updates content immediately after the live region has mounted; preserves a custom render prop on
// the visible element; restores the marker before unmounting during the reset delay; skips the…

import { beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { userAgent } from "#lib/foundation/kernel/kernel-user-agent.js";

import { rest, useFakeTime } from "../../kit/kit-time.js";
import ComboboxLiveRegion from "./fixtures/combobox-live-region.svelte";

const INITIAL_LIVE_REGION_TEXT_MUTATION_RESET_DELAY = 200;

describe("Combobox.Status", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	it("renders only when open", async () => {
		await render(ComboboxLiveRegion, { part: "status", text: "Searching…" });

		expect(page.getByTestId("status").query()).toBe(null);
		await userEvent.click(page.getByTestId("input").element());
		await vi.waitFor(() => expect(page.getByTestId("status").element()).not.toBe(null));
	});

	describe("a11y", () => {
		useFakeTime();

		const status = { part: "status", rootProps: { defaultOpen: true } } as const;

		it("removes the initial text mutation after the reset delay", async () => {
			await render(ComboboxLiveRegion, { ...status, text: "Searching…" });

			expect(page.getByRole("status").element()).toBe(page.getByTestId("status").element());
			expect(page.getByTestId("status").element().textContent).toBe("Searching…⁠");

			await rest(INITIAL_LIVE_REGION_TEXT_MUTATION_RESET_DELAY);

			expect(page.getByTestId("status").element().textContent).toBe("Searching…");
		});

		it("updates content immediately after the live region has mounted", async () => {
			const view = await render(ComboboxLiveRegion, status);

			expect(page.getByRole("status").element()).toBe(page.getByTestId("status").element());
			expect(page.getByTestId("status").element()).toHaveTextContent("");

			await view.rerender({ text: "Searching…" });

			expect(page.getByTestId("status").element()).toHaveTextContent("Searching…");
		});

		it("preserves a custom render prop on the visible element", async () => {
			await render(ComboboxLiveRegion, { ...status, text: "Searching…", custom: true });

			expect(page.getByTestId("custom-status").element().tagName).toBe("P");
			expect(page.getByRole("status").element()).toBe(page.getByTestId("custom-status").element());
			expect(page.getByTestId("custom-status").element().textContent).toBe("Searching…⁠");

			await rest(INITIAL_LIVE_REGION_TEXT_MUTATION_RESET_DELAY);

			expect(page.getByTestId("custom-status").element().textContent).toBe("Searching…");
		});

		it("restores the marker before unmounting during the reset delay", async () => {
			const view = await render(ComboboxLiveRegion, { ...status, text: "Searching…" });

			const element = page.getByTestId("status").element();
			expect(element.textContent).toBe("Searching…⁠");

			await view.unmount();

			expect(element.textContent).toBe("Searching…");
		});
	});
});

describe("<Combobox.Status /> iOS", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	useFakeTime();

	it("skips the initial text mutation", async () => {
		const ios = vi.spyOn(userAgent.os, "ios", "get").mockReturnValue(true);
		onTestFinished(() => ios.mockRestore());
		// `apple` and `voiceOver` read the agent directly, so they follow iOS only through their own spies.
		const apple = vi.spyOn(userAgent.os, "apple", "get").mockReturnValue(true);
		onTestFinished(() => apple.mockRestore());
		await render(ComboboxLiveRegion, {
			part: "status",
			text: "Searching…",
			rootProps: { defaultOpen: true },
		});

		expect(page.getByRole("status").element()).toBe(page.getByTestId("status").element());
		expect(page.getByTestId("status").element().textContent).toBe("Searching…");

		await rest(INITIAL_LIVE_REGION_TEXT_MUTATION_RESET_DELAY);

		expect(page.getByTestId("status").element().textContent).toBe("Searching…");
	});
});
