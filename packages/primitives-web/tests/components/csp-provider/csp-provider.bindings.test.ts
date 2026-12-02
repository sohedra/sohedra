// What CSPProvider's context gives the parts inside it: the style that hides Select's native
// scrollbar is left out when style elements are disabled, carries the nonce, and is rendered
// without a provider. The style goes to `document.head` and leaves with the last part using it.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import CspProviderDemo from "./fixtures/csp-provider-demo.svelte";
import CspProviderScrollArea from "./fixtures/csp-provider-scroll-area.svelte";

function queryDisableScrollbarStyle() {
	const styles = Array.from(document.querySelectorAll("style"));
	return (
		styles.find((element) => element.textContent?.includes(".sohedra-disable-scrollbar")) ?? null
	);
}

describe("CSPProvider", () => {
	it("does not render inline style tags when disableStyleElements is true", async () => {
		const screen = await render(CspProviderScrollArea, {
			providerProps: { disableStyleElements: true },
		});
		await expect.element(screen.getByTestId("viewport")).toBeInTheDocument();

		expect(queryDisableScrollbarStyle()).toBeNull();
	});

	it("applies nonce to inline style tags", async () => {
		const screen = await render(CspProviderScrollArea, { providerProps: { nonce: "test-nonce" } });
		await expect.element(screen.getByTestId("viewport")).toBeInTheDocument();

		const style = queryDisableScrollbarStyle();
		expect(style).not.toBeNull();
		expect(style).toHaveAttribute("nonce", "test-nonce");
	});

	it("renders inline style tags by default", async () => {
		const screen = await render(CspProviderScrollArea);
		await expect.element(screen.getByTestId("viewport")).toBeInTheDocument();

		const style = queryDisableScrollbarStyle();
		expect(style).not.toBeNull();
	});

	it("does not render Select inline style tags when disableStyleElements is true", async () => {
		await render(CspProviderDemo, { providerProps: { disableStyleElements: true } });
		await expect.element(page.getByRole("option", { name: "a" })).toBeInTheDocument();

		expect(queryDisableScrollbarStyle()).toBeNull();
	});

	it("applies the nonce to Select's inline style tag", async () => {
		await render(CspProviderDemo, { providerProps: { nonce: "test-nonce" } });
		await expect.element(page.getByRole("option", { name: "a" })).toBeInTheDocument();

		const style = queryDisableScrollbarStyle();
		expect(style).not.toBeNull();
		expect(style).toHaveAttribute("nonce", "test-nonce");
	});

	it("renders Select's inline style tag without a provider", async () => {
		await render(CspProviderDemo);
		await expect.element(page.getByRole("option", { name: "a" })).toBeInTheDocument();

		expect(queryDisableScrollbarStyle()).not.toBeNull();
	});
});
