// Checkbox's server HTML and its hydration: what the server renders for each part, the
// accessibility tree before and after hydration, hydration without a mismatch, and an explicit id
// that only reaches the control once hydrated while Field.Label keeps pointing at it.
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import { hydrateOnPage, renderOnServer, serverHtmlOnPage } from "../../kit/kit-server.js";
import CheckboxIdField from "./fixtures/checkbox-id-field.svelte";
import CheckboxPage from "./fixtures/checkbox-page.svelte";

const PAGE = new URL("./fixtures/checkbox-page.svelte", import.meta.url);
const ID_FIELD = new URL("./fixtures/checkbox-id-field.svelte", import.meta.url);

/**
 * The page's server HTML on the page, not hydrated. Its first checkbox's parts are found by place,
 * not by role: the root first in the wrapping label, its indicator inside it, the hidden input
 * after it.
 */
async function serverPage(props: Record<string, unknown> = {}) {
	const container = serverHtmlOnPage(await renderOnServer(PAGE, props));
	const label = container.querySelector("label")!;
	const root = label.querySelector<HTMLElement>('[role="checkbox"]')!;
	return {
		container,
		root,
		indicator: root.firstElementChild as HTMLElement | null,
		input: label.querySelector<HTMLInputElement>('input[type="checkbox"]')!,
	};
}

describe("Checkbox server HTML", () => {
	it("renders the root as an unchecked checkbox, with no indicator and no state it wasn't given", async () => {
		const { root, indicator, input } = await serverPage();

		expect(root.tagName).toBe("SPAN");
		expect(root).toHaveAttribute("aria-checked", "false");
		expect(root).toHaveAttribute("tabindex", "0");
		expect(root).toHaveAttribute("data-unchecked", "");
		expect(root).not.toHaveAttribute("data-checked");
		expect(root).not.toHaveAttribute("aria-required");
		expect(root).not.toHaveAttribute("aria-readonly");
		expect(root).not.toHaveAttribute("aria-disabled");
		expect(indicator).toBe(null);
		expect(input).toHaveAttribute("aria-hidden", "true");
		expect(input).toHaveAttribute("tabindex", "-1");
	});

	it("renders the checked state on the root, the indicator and the hidden input", async () => {
		const { root, indicator, input } = await serverPage({ checked: true });

		expect(root).toHaveAttribute("aria-checked", "true");
		expect(root).toHaveAttribute("data-checked", "");
		expect(indicator).toHaveAttribute("data-checked", "");
		expect(input).toHaveAttribute("checked");
	});

	it("renders the mixed state on the root and the indicator", async () => {
		const { root, indicator } = await serverPage({ indeterminate: true });

		expect(root).toHaveAttribute("aria-checked", "mixed");
		expect(root).toHaveAttribute("data-indeterminate", "");
		expect(indicator).toHaveAttribute("data-indeterminate", "");
	});

	it("renders disabled, read-only and required on the root and the hidden input", async () => {
		const { root, input } = await serverPage({ disabled: true, readOnly: true, required: true });

		expect(root).toHaveAttribute("aria-disabled", "true");
		expect(root).toHaveAttribute("aria-readonly", "true");
		expect(root).toHaveAttribute("aria-required", "true");
		expect(root).toHaveAttribute("data-disabled", "");
		expect(input).toHaveAttribute("disabled");
		expect(input).toHaveAttribute("required");
	});

	it("points a Field.Label at the hidden input it renders beside", async () => {
		const container = serverHtmlOnPage(await renderOnServer(ID_FIELD, {}));
		const label = container.querySelector("label")!;
		const input = container.querySelector<HTMLInputElement>('input[type="checkbox"]')!;

		expect(input.id).not.toBe("");
		expect(label).toHaveAttribute("for", input.id);
	});
});

describe("Checkbox hydration", () => {
	it("hydrates without a mismatch, and names each checkbox once hydrated", async () => {
		const { container } = await serverPage();
		const tree = page.elementLocator(container);
		await expect.element(tree).toMatchAriaInlineSnapshot(`
			- checkbox "Accept the terms"
			- text: Accept the terms
			- checkbox "Subscribe"
			- text: Subscribe
			- paragraph: Weekly, no spam.
			- text: Pick this to continue.
			- checkbox "Remember me"
			- text: Remember me Send a copy
			- checkbox "Send a copy"
		`);

		hydrateOnPage(container, CheckboxPage, {});

		await expect.element(tree).toMatchAriaInlineSnapshot(`
			- checkbox "Accept the terms"
			- text: Accept the terms
			- checkbox "Subscribe"
			- text: Subscribe
			- paragraph: Weekly, no spam.
			- text: Pick this to continue.
			- checkbox "Remember me"
			- text: Remember me Send a copy
			- checkbox "Send a copy"
		`);
	});

	// An explicit `id` only reaches the DOM once registration runs, so the server markup carries
	// the scope's generated id on both the label and the control. Rendering `id` right away would
	// leave Field.Label's `for` pointing at nothing until hydration.
	it.each([false, true])(
		"takes an explicit id once hydrated, and keeps Field.Label pointing at it (nativeButton=%s)",
		async (nativeButton) => {
			const props = { checkboxId: "explicit", nativeButton };
			const container = serverHtmlOnPage(await renderOnServer(ID_FIELD, props));
			const control = () =>
				nativeButton
					? container.querySelector<HTMLElement>('[role="checkbox"]')!
					: container.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
			const label = page.elementLocator(container.querySelector("label")!);

			expect(control().id).not.toBe("");
			expect(control()).not.toHaveAttribute("id", "explicit");
			await expect.element(label).toHaveAttribute("for", control().id);

			hydrateOnPage(container, CheckboxIdField, props);

			await expect.element(page.elementLocator(control())).toHaveAttribute("id", "explicit");
			await expect.element(label).toHaveAttribute("for", "explicit");
		},
	);
});
