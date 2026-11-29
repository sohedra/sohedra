// Collapsible's server HTML in the browser and its hydration: an open panel's keyframe mount
// animation stays off from the server render on, and a hydrated collapsible toggles.

import { describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";

import { hydrateOnPage, renderOnServer, serverHtmlOnPage } from "../../kit/kit-server.js";
import { injectStyle } from "../../kit/kit-style.js";
import CollapsibleDemo from "./fixtures/collapsible-demo.svelte";

const SSR = new URL("./fixtures/collapsible-panel-ssr.svelte", import.meta.url);
const DEMO = new URL("./fixtures/collapsible-demo.svelte", import.meta.url);

const SLIDE_DOWN_KEYFRAMES = `
	@keyframes panel-slide-down {
		from {
			height: 0;
		}

		to {
			height: var(--collapsible-panel-height);
		}
	}
`;

/** A stylesheet for this test, removed when it ends. */
function style(css: string) {
	injectStyle(css);
}

describe("Collapsible.Panel", () => {
	describe("server-side rendering", () => {
		it("suppresses the initial keyframe animation when rendered open", async () => {
			style(`
				${SLIDE_DOWN_KEYFRAMES}

				.animation-test-panel[data-open] {
					animation: panel-slide-down 100ms linear;
				}
			`);
			serverHtmlOnPage(await renderOnServer(SSR));

			expect(page.getByTestId("panel").element().style.animationName).toBe("none");
		});

		it("suppresses the initial keyframe animation from inline styles when rendered open", async () => {
			style(SLIDE_DOWN_KEYFRAMES);
			serverHtmlOnPage(await renderOnServer(SSR, { inline: true }));

			const panel = page.getByTestId("panel").element();

			expect(panel.style.animationName).toBe("none");
			expect(panel.style.animationDuration).toBe("100ms");
		});
	});
});

describe("Collapsible hydration", () => {
	it("hydrates an open collapsible without a mismatch, and its trigger closes the panel", async () => {
		const props = {
			rootProps: { defaultOpen: true },
			triggerText: "Trigger",
			panelProps: { "data-testid": "panel" },
		};
		const container = serverHtmlOnPage(await renderOnServer(DEMO, props));
		const serverId = container.querySelector('[data-testid="panel"]')!.id;
		hydrateOnPage(container, CollapsibleDemo, props);

		const trigger = page.getByRole("button", { name: "Trigger" });
		await expect.element(trigger).toHaveAttribute("aria-controls", serverId);
		await userEvent.click(trigger);
		await expect.element(trigger).toHaveAttribute("aria-expanded", "false");
		await expect.element(page.getByTestId("panel")).not.toBeInTheDocument();
	});
});
