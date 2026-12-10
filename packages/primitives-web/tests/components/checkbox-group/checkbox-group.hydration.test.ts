// CheckboxGroup's server HTML and its hydration in a Field: unique ids before hydration, the
// Field.Label pointing at a checkbox's labelable element there, then naming the group instead once
// hydrated, and a parent checkbox's aria-controls, which names its children only once they mount.
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import { hydrateOnPage, renderOnServer, serverHtmlOnPage } from "../../kit/kit-server.js";
import type { CheckboxGroupInFieldProps } from "./fixtures/checkbox-group-in-field.svelte";
import CheckboxGroupInField from "./fixtures/checkbox-group-in-field.svelte";

const IN_FIELD = new URL("./fixtures/checkbox-group-in-field.svelte", import.meta.url);

const render = (nativeButton: boolean) => (nativeButton ? ("button" as const) : undefined);

/** A parent and two children sharing one Field.Root, which a Field.Label names. */
const shared = (nativeButton: boolean): CheckboxGroupInFieldProps => ({
	field: { name: "apples" },
	fieldLabel: "Apples",
	group: { allValues: ["fuji", "gala"] },
	checkboxes: [
		{ parent: true, "data-testid": "parent" },
		{ value: "fuji", "data-testid": "fuji" },
		{ value: "gala", "data-testid": "gala" },
	].map((props) => ({ props, render: render(nativeButton) })),
});

/** One grouped checkbox (a child, or the parent) labelled by its Field.Item's Field.Label. */
const itemLabel = (nativeButton: boolean, parent: boolean): CheckboxGroupInFieldProps => ({
	field: { name: "apple" },
	group: { allValues: ["fuji"] },
	checkboxes: [
		{
			item: true,
			label: "after",
			labelText: "Fuji",
			props: { parent, value: parent ? undefined : "fuji" },
			render: render(nativeButton),
		},
	],
});

/** A parent and a child, each in a Field.Item with its own label. */
const parentAndChild = (nativeButton: boolean): CheckboxGroupInFieldProps => ({
	field: { name: "apple" },
	group: { allValues: ["fuji"] },
	checkboxes: [
		{
			item: true,
			label: "after",
			labelText: "All",
			props: { parent: true, "data-testid": "parent" },
			render: render(nativeButton),
		},
		{
			item: true,
			label: "after",
			labelText: "Fuji",
			props: { value: "fuji", "data-testid": "fuji" },
			render: render(nativeButton),
		},
	],
});

/** The server HTML of the in-field fixture with `props`, on the page and not hydrated. */
async function serverField(props: CheckboxGroupInFieldProps) {
	return serverHtmlOnPage(await renderOnServer(IN_FIELD, props as Record<string, unknown>));
}

// `expectedCount` is required: a set of unique ids is trivially unique when it is empty, so a
// regression that drops every id would otherwise pass.
function expectUniqueIds(container: HTMLElement, expectedCount: number) {
	const ids = Array.from(container.querySelectorAll("[id]"), (element) => element.id);
	expect(ids).toHaveLength(expectedCount);
	expect(new Set(ids).size).toBe(ids.length);
}

describe("CheckboxGroup server HTML", () => {
	it.each([false, true])(
		"keeps every id unique in a group sharing one Field.Root (nativeButton=%s)",
		async (nativeButton) => {
			const container = await serverField(shared(nativeButton));
			expectUniqueIds(container, nativeButton ? 4 : 7);
		},
	);

	it.each([
		{ nativeButton: false, parent: false },
		{ nativeButton: true, parent: false },
		{ nativeButton: false, parent: true },
		{ nativeButton: true, parent: true },
	])(
		"points a Field.Item's label at its checkbox's labelable element (nativeButton=$nativeButton, parent=$parent)",
		async ({ nativeButton, parent }) => {
			const container = await serverField(itemLabel(nativeButton, parent));
			const control = nativeButton
				? container.querySelector<HTMLElement>('[role="checkbox"]')!
				: container.querySelector<HTMLInputElement>('input[type="checkbox"]')!;

			expect(control.id).not.toBe("");
			expect(container.querySelector('[data-testid="label"]')).toHaveAttribute("for", control.id);
		},
	);
});

describe("CheckboxGroup hydration", () => {
	// The group takes the label once it mounts, so the server HTML still carries the `for` the
	// field resolved before the group registered.
	it("lets the Field.Label name the group, not point at a checkbox, once hydrated", async () => {
		const container = await serverField(shared(false));
		const label = page.elementLocator(
			Array.from(container.querySelectorAll("label")).find(
				(element) => element.textContent === "Apples",
			)!,
		);

		expect(label.element()).toHaveAttribute("for");

		hydrateOnPage(container, CheckboxGroupInField, shared(false));

		await expect.element(label).not.toHaveAttribute("for");
		await expect
			.element(page.elementLocator(container.querySelector('[role="group"]')!))
			.toHaveAttribute("aria-labelledby", label.element().id);
	});

	it.each([false, true])(
		"names a parent's children in aria-controls only once they mount (nativeButton=%s)",
		async (nativeButton) => {
			const props = parentAndChild(nativeButton);
			const container = await serverField(props);
			const byTestId = (id: string) =>
				container.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
			const labels = container.querySelectorAll('[data-testid="label"]');

			// Server markup claims nothing: the parent can't control a child that hasn't mounted.
			expect(byTestId("parent")).not.toHaveAttribute("aria-controls");

			// Each label must reach its own item's labelable element: the button itself with
			// `nativeButton`, the hidden input rendered next to it otherwise.
			for (const [index, control] of [byTestId("parent"), byTestId("fuji")].entries()) {
				const labelable = nativeButton ? control : control.nextElementSibling;
				expect(labelable).not.toBe(null);
				expect(labels[index]).toHaveAttribute("for", labelable!.id);
			}

			hydrateOnPage(container, CheckboxGroupInField, props);

			// The relationship has to reach the exposed checkbox, not the hidden input behind it.
			await expect
				.element(page.elementLocator(byTestId("parent")))
				.toHaveAttribute("aria-controls", byTestId("fuji").id);
		},
	);
});
