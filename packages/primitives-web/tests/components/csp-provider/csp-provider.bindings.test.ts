// What CSPProvider's context gives the parts inside it: the styles that hide a native scrollbar and
// a password input's reveal button are left out when style elements are disabled, carry the nonce,
// and are rendered without a provider. A style goes to `document.head` and leaves with its last part.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import CspProviderDemo from "./fixtures/csp-provider-demo.svelte";
import CspProviderPasswordField from "./fixtures/csp-provider-password-field.svelte";
import CspProviderScrollArea from "./fixtures/csp-provider-scroll-area.svelte";

function queryDisableScrollbarStyle() {
	const styles = Array.from(document.querySelectorAll("style"));
	return (
		styles.find((element) => element.textContent?.includes(".sohedra-disable-scrollbar")) ?? null
	);
}

function queryHideNativeRevealStyle() {
	const styles = Array.from(document.querySelectorAll("style"));
	return (
		styles.find((element) => element.textContent?.includes(".sohedra-hide-native-reveal")) ?? null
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

	it("does not render PasswordField's inline style tag when disableStyleElements is true", async () => {
		const screen = await render(CspProviderPasswordField, {
			providerProps: { disableStyleElements: true },
		});
		await expect
			.element(screen.getByRole("textbox", { name: "Password" }))
			.toHaveClass("sohedra-hide-native-reveal");

		expect(queryHideNativeRevealStyle()).toBeNull();
	});

	it("applies the nonce to PasswordField's inline style tag", async () => {
		const screen = await render(CspProviderPasswordField, {
			providerProps: { nonce: "test-nonce" },
		});
		await expect.element(screen.getByRole("textbox", { name: "Password" })).toBeInTheDocument();

		const style = queryHideNativeRevealStyle();
		expect(style).not.toBeNull();
		expect(style).toHaveAttribute("nonce", "test-nonce");
	});
});
