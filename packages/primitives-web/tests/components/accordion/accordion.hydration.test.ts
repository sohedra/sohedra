// Accordion's server HTML in the browser and its hydration: the generated trigger and panel ids
// still link them once hydrated, and an open panel's keyframe mount animation stays off.

import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import { renderOnServer, serverHtmlOnPage, ssrHydration } from "../../kit/kit-server.js";
import { injectStyle } from "../../kit/kit-style.js";
import AccordionDemo from "./fixtures/accordion-demo.svelte";

const DEMO = new URL("./fixtures/accordion-demo.svelte", import.meta.url);
const SSR = new URL("./fixtures/accordion-panel-ssr.svelte", import.meta.url);

describe("Accordion.Root", () => {
	describe("ARIA attributes", () => {
		it("preserves generated part associations during hydration", async () => {
			const props = { rootProps: { defaultValue: [0] }, items: [{ itemProps: { value: 0 } }] };
			const html = await renderOnServer(DEMO, props);
			ssrHydration(AccordionDemo, props, html, (container) => {
				const trigger = container.querySelector("button")!;
				const panel = container.querySelector("[role=region]")!;
				expect(trigger).toHaveAttribute("aria-controls", panel.id);
				expect(panel).toHaveAttribute("aria-labelledby", trigger.id);
			});
		});
	});
});

describe("Accordion.Panel", () => {
	describe("server-side rendering", () => {
		it("suppresses the initial keyframe animation from inline styles when rendered open", async () => {
			injectStyle(`
				@keyframes panel-slide-down {
					from { height: 0; }
					to { height: var(--accordion-panel-height); }
				}
			`);
			serverHtmlOnPage(await renderOnServer(SSR));

			const panel = page.getByTestId("panel").element();

			expect(panel.style.animationName).toBe("none");
			expect(panel.style.animationDuration).toBe("100ms");
		});
	});
});
