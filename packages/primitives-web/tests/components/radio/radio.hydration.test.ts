// Radio's server HTML and its hydration: what the server renders for the root, the indicator and
// the hidden input, the accessibility tree before and after hydration, and hydration without a
// mismatch.
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import { hydrateOnPage, renderOnServer, serverHtmlOnPage } from "../../kit/kit-server.js";
import RadioPage from "./fixtures/radio-page.svelte";

const PAGE = new URL("./fixtures/radio-page.svelte", import.meta.url);

/** The page's server HTML on the page, not hydrated, and its radios' roots and hidden inputs. */
async function serverPage(props: Record<string, unknown> = {}) {
	const container = serverHtmlOnPage(await renderOnServer(PAGE, props));
	return {
		container,
		roots: Array.from(container.querySelectorAll<HTMLElement>('[role="radio"]')),
		inputs: Array.from(container.querySelectorAll<HTMLInputElement>('input[type="radio"]')),
	};
}

describe("Radio server HTML", () => {
	it("renders each radio unchecked, with no indicator and no state it wasn't given", async () => {
		const { roots, inputs } = await serverPage();
		const [small] = roots;

		expect(small!.tagName).toBe("SPAN");
		expect(small).toHaveAttribute("aria-checked", "false");
		expect(small).toHaveAttribute("data-unchecked", "");
		expect(small).not.toHaveAttribute("aria-disabled");
		expect(small!.firstElementChild).toBe(null);
		expect(inputs[0]).toHaveAttribute("aria-hidden", "true");
		expect(inputs[0]).toHaveAttribute("tabindex", "-1");
		expect(inputs[0]).toHaveAttribute("value", "small");
	});

	it("renders the checked radio, its indicator and its hidden input", async () => {
		const { roots, inputs } = await serverPage({ value: "medium" });

		expect(roots[1]).toHaveAttribute("aria-checked", "true");
		expect(roots[1]).toHaveAttribute("data-checked", "");
		expect(roots[1]!.firstElementChild).toHaveAttribute("data-checked", "");
		expect(inputs[1]).toHaveAttribute("checked");
		expect(roots[0]).toHaveAttribute("aria-checked", "false");
	});

	it("renders a disabled radio on its root and its hidden input", async () => {
		const { roots, inputs } = await serverPage();

		expect(roots[2]).toHaveAttribute("aria-disabled", "true");
		expect(roots[2]).toHaveAttribute("data-disabled", "");
		expect(inputs[2]).toHaveAttribute("disabled");
	});

	it("gives the hidden input the id a native label points at", async () => {
		const { container, inputs } = await serverPage();

		expect(inputs[2]).toHaveAttribute("id", "large");
		expect(container.querySelector('label[for="large"]')).not.toBe(null);
	});
});

describe("Radio hydration", () => {
	it("hydrates without a mismatch, and names each radio once hydrated", async () => {
		const { container } = await serverPage();
		const tree = page.elementLocator(container);
		await expect.element(tree).toMatchAriaInlineSnapshot(`
			- text: Size
			- radiogroup "Size":
			  - radio "small"
			  - text: small
			  - radio "medium"
			  - text: medium large
			  - radio "large" [disabled]
		`);

		hydrateOnPage(container, RadioPage, {});

		await expect.element(tree).toMatchAriaInlineSnapshot(`
			- text: Size
			- radiogroup "Size":
			  - radio "small"
			  - text: small
			  - radio "medium"
			  - text: medium large
			  - radio "large" [disabled]
		`);
	});
});
