// Tabs' server HTML on the page and its hydration: the same accessibility tree before and after,
// without a mismatch; the indicator's pre-hydration script, run on server markup before hydration,
// and dropped once hydrated.

import { afterEach, describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";

import { TABS_INDICATOR_PREHYDRATION_SCRIPT } from "#lib/components/tabs/tabs-indicator-script.js";

import { nextFrame } from "../../kit/kit-frames.js";
import {
	hydrateOnPage,
	renderOnServer,
	serverHtmlOnPage,
	ssrHydration,
} from "../../kit/kit-server.js";
import TabsPage from "./fixtures/tabs-page.svelte";
import TabsPrehydration from "./fixtures/tabs-prehydration.svelte";

const PAGE = new URL("./fixtures/tabs-page.svelte", import.meta.url);
const PREHYDRATION = new URL("./fixtures/tabs-prehydration.svelte", import.meta.url);

describe("Tabs hydration", () => {
	it("names the panel by its tab once hydrated, without a mismatch", async () => {
		const container = serverHtmlOnPage(await renderOnServer(PAGE));
		const tree = page.elementLocator(container);
		await expect.element(tree).toMatchAriaInlineSnapshot(`
			- tablist "Project":
			  - tab "Overview" [selected]
			  - tab "Activity"
			  - tab "Settings" [disabled]
			- tabpanel: Overview content
		`);

		hydrateOnPage(container, TabsPage, {});

		await expect.element(tree).toMatchAriaInlineSnapshot(`
			- tablist "Project":
			  - tab "Overview" [selected]
			  - tab "Activity"
			  - tab "Settings" [disabled]
			- tabpanel "Overview": Overview content
		`);
	});
});

describe("<Tabs.Indicator /> hydration", () => {
	it("removes the pre-hydration script once hydrated", async () => {
		let script: Element | null | undefined;
		const { before } = ssrHydration(
			TabsPrehydration,
			{},
			await renderOnServer(PREHYDRATION),
			(container) => {
				script = container.querySelector("script");
			},
		);

		expect(before.some((element) => element.tag === "script")).toBe(true);
		expect(script).toBe(null);
	});
});

describe("<Tabs.Indicator /> pre-hydration script execution", () => {
	let host: HTMLDivElement | undefined;

	afterEach(() => {
		host?.remove();
	});

	// Builds the server-emitted markup by hand and executes the real script against it, as the
	// browser would before hydration.
	function renderServerMarkup({
		hidden = false,
		activeTabStyle = "width: 100px; height: 40px;",
	} = {}) {
		host = document.createElement("div");
		if (hidden) {
			host.style.display = "none";
		}
		host.innerHTML =
			'<div role="tablist" style="width: 300px; height: 40px; position: relative;">' +
			`<button data-active style="${activeTabStyle} padding: 0; border: 0;">One</button>` +
			'<button style="width: 100px; height: 40px; padding: 0; border: 0;">Two</button>' +
			"<span hidden></span>" +
			"</div>";
		document.body.appendChild(host);

		const tabsList = host.querySelector<HTMLElement>('[role="tablist"]')!;
		const activeTab = host.querySelector<HTMLElement>("[data-active]")!;
		const indicator = host.querySelector<HTMLElement>("span")!;

		const scriptElement = document.createElement("script");
		scriptElement.textContent = TABS_INDICATOR_PREHYDRATION_SCRIPT;
		// Appending an inline script executes it synchronously with `document.currentScript` set.
		indicator.after(scriptElement);

		return { tabsList, activeTab, indicator };
	}

	// A ResizeObserver delivers in the frame after a layout change: two frames have room for it.
	const observerTurn = async () => {
		await nextFrame();
		await nextFrame();
	};

	it("positions the indicator once a hidden streamed segment becomes visible", async () => {
		const { activeTab, indicator } = renderServerMarkup({ hidden: true });

		expect(indicator).toHaveAttribute("hidden");
		host!.style.display = "";

		await vi.waitFor(() => {
			expect(indicator).not.toHaveAttribute("hidden");
		});
		expect(getComputedStyle(indicator).getPropertyValue("--active-tab-width")).toBe(
			`${activeTab.offsetWidth}px`,
		);
	});

	it("does not resurrect the indicator when the captured tab is no longer active", async () => {
		const { activeTab, indicator } = renderServerMarkup({ hidden: true });

		// Simulate hydration switching to a value with no matching tab.
		activeTab.removeAttribute("data-active");
		host!.style.display = "";

		// Give the ResizeObserver its turn after the reveal.
		await observerTurn();
		expect(indicator).toHaveAttribute("hidden");
	});

	it("stops once hydration has revealed the indicator", async () => {
		const { tabsList, indicator } = renderServerMarkup({ hidden: true });

		// Simulate hydration taking ownership before the observer delivers: it reveals the
		// indicator and writes its own position variables.
		indicator.removeAttribute("hidden");
		indicator.style.setProperty("--active-tab-width", "55px");
		host!.style.display = "";

		await observerTurn();
		expect(getComputedStyle(indicator).getPropertyValue("--active-tab-width")).toBe("55px");

		// The observer must have disconnected, so later resizes change nothing.
		tabsList.style.width = "500px";
		await observerTurn();
		expect(getComputedStyle(indicator).getPropertyValue("--active-tab-width")).toBe("55px");
	});

	it("keeps observing until the active tab is fully measurable", async () => {
		// The tab has width but no height yet (styles or images still loading).
		const { activeTab, indicator } = renderServerMarkup({
			activeTabStyle: "width: 100px; height: 0; overflow: hidden;",
		});

		await observerTurn();
		expect(indicator).toHaveAttribute("hidden");

		activeTab.style.height = "40px";

		await vi.waitFor(() => {
			expect(indicator).not.toHaveAttribute("hidden");
		});
	});
});
