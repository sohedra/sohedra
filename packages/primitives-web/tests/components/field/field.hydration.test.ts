// Field's server HTML on the page and its hydration: the accessibility tree before and after, the
// ids, labels, descriptions and errors kept, focus and text the page held before hydration, and
// hydration without a mismatch.

import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import {
	hydrateOnPage,
	renderOnServer,
	serverHtmlOnPage,
	ssrHydration,
} from "../../kit/kit-server.js";
import FieldLabelControlSwap from "./fixtures/field-label-control-swap.svelte";
import FieldPage from "./fixtures/field-page.svelte";
import FieldSsrFields from "./fixtures/field-ssr-fields.svelte";

const PAGE = new URL("./fixtures/field-page.svelte", import.meta.url);
const FIELDS = new URL("./fixtures/field-ssr-fields.svelte", import.meta.url);
const SWAP = new URL("./fixtures/field-label-control-swap.svelte", import.meta.url);

describe("Field hydration", () => {
	it("names each control by its label before and after hydration", async () => {
		const container = serverHtmlOnPage(await renderOnServer(PAGE));
		const tree = page.elementLocator(container);
		await expect.element(tree).toMatchAriaInlineSnapshot(`
			- text: Email
			- textbox "Email": ada@example.com
			- paragraph: We never share it.
			- text: Enter a valid email. News
			- switch "News"
		`);

		hydrateOnPage(container, FieldPage, {});

		await expect.element(tree).toMatchAriaInlineSnapshot(`
			- text: Email
			- textbox "Email": ada@example.com
			- paragraph: We never share it.
			- text: Enter a valid email. News
			- switch "News"
		`);
	});

	it("keeps the server's ids through hydration", async () => {
		const html = await renderOnServer(PAGE);
		const { before, after } = ssrHydration(FieldPage, {}, html);
		const ids = (snapshot: typeof before) => snapshot.map((element) => element.id).filter(Boolean);
		expect(ids(after)).toEqual(expect.arrayContaining(ids(before)));
	});

	it("keeps each control's id from the server", async () => {
		const html = await renderOnServer(FIELDS);
		let ids: string[] = [];
		const { before, after } = ssrHydration(FieldSsrFields, {}, html, (container) => {
			ids = Array.from(container.querySelectorAll("input"), (input) => input.id);
		});

		const serverIds = before.filter((element) => element.tag === "input").map(({ id }) => id);
		expect(serverIds.every(Boolean)).toBe(true);
		expect(new Set(serverIds).size).toBe(serverIds.length);
		expect(after.filter((element) => element.tag === "input").map(({ id }) => id)).toEqual(
			serverIds,
		);
		expect(ids).toEqual(serverIds);
	});

	it("keeps label, description and error links from the server", async () => {
		// `ssrHydration` throws if hydration logs a warning.
		const { before, after } = ssrHydration(
			FieldSsrFields,
			{},
			await renderOnServer(FIELDS),
			(container) => {
				const get = (id: string) => container.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
				const labelA = get("label-a");
				const controlA = get("control-a");
				// The label points at the control on the server and after hydration.
				expect(labelA.getAttribute("for")).toBe(controlA.id);
				// Descriptions register after mount.
				expect(controlA).toHaveAttribute("aria-describedby", get("description-a").id);

				const labelC = get("label-c");
				const switchC = get("switch-c");
				const hiddenInput =
					switchC.parentElement!.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
				expect(labelC.getAttribute("for")).toBe(hiddenInput.id);
				expect(switchC).toHaveAttribute("aria-labelledby", labelC.id);
				expect(switchC.getAttribute("aria-describedby")).toBe(get("error-c").id);
				expect(switchC).toHaveAttribute("aria-invalid", "true");
			},
		);
		// Ids are unchanged by hydration. (`data-filled` and `data-focused` come from the control
		// after mount, so they appear after hydration.)
		const ids = (elements: typeof before) => elements.map(({ tag, id }) => `${tag}#${id}`);
		expect(ids(after)).toEqual(ids(before));
	});

	it("names and describes only elements in the document once hydrated", async () => {
		ssrHydration(FieldSsrFields, {}, await renderOnServer(FIELDS), (container) => {
			const ids = new Set(Array.from(container.querySelectorAll("[id]"), (element) => element.id));
			const named = Array.from(
				container.querySelectorAll("[aria-labelledby], [aria-describedby]"),
				(element) =>
					`${element.getAttribute("aria-labelledby") ?? ""} ${element.getAttribute("aria-describedby") ?? ""}`,
			).flatMap((list) => list.split(" ").filter(Boolean));
			expect(named.length).toBeGreaterThan(0);
			expect(named.filter((id) => !ids.has(id))).toEqual([]);
		});
	});

	it("keeps aria-labelledby valid when toggling from Checkbox.Root to Select.Root after hydration", async () => {
		const html = await renderOnServer(SWAP);
		const server = serverHtmlOnPage(html);
		const serverLabel = server.querySelector<HTMLElement>('[data-testid="label"]')!;
		expect(serverLabel.id).not.toBe("");
		expect(server.querySelector('[data-testid="checkbox"]')).toHaveAttribute(
			"aria-labelledby",
			serverLabel.id,
		);
		server.remove();

		// `ssrHydration` throws if hydration logs a warning.
		ssrHydration(FieldLabelControlSwap, {}, html, (container) => {
			const find = (testid: string) => container.querySelector(`[data-testid="${testid}"]`)!;
			const toggle = container.querySelector<HTMLButtonElement>("button:not([role])")!;
			const label = find("label");
			expect(find("checkbox")).toHaveAttribute("aria-labelledby", label.id);

			toggle.click();
			flushSync();
			expect(find("trigger")).toHaveAttribute("aria-labelledby", label.id);

			toggle.click();
			flushSync();
			expect(find("checkbox")).toHaveAttribute("aria-labelledby", label.id);
		});
	});

	// The autofocused field (b) has no Field.Label, so this checks that the label of an unfocused
	// field (a) doesn't show `data-focused`.
	it("shows data-focused on the field whose control had focus before hydration", async () => {
		const container = serverHtmlOnPage(await renderOnServer(FIELDS));
		const get = (id: string) => container.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
		const control = get("control-b");
		await expect.element(control).toHaveAttribute("autofocus");

		// The browser's autofocus, which the server HTML can't trigger once on the page: the script's
		// focus stands in for it.
		control.focus();
		expect(control).toBe(document.activeElement);

		hydrateOnPage(container, FieldSsrFields, {});

		await expect.element(get("root-b")).toHaveAttribute("data-focused", "");
		await expect.element(control).toHaveAttribute("data-focused", "");
		await expect.element(get("root-a")).not.toHaveAttribute("data-focused");
		await expect.element(get("label-a")).not.toHaveAttribute("data-focused");
	});

	it("keeps text typed before hydration, and writes it through bind:value", async () => {
		const container = serverHtmlOnPage(await renderOnServer(FIELDS));
		const get = (id: string) => container.querySelector<HTMLInputElement>(`[data-testid="${id}"]`)!;
		// The user types before the app hydrates.
		await userEvent.fill(get("control-a"), "typed a");
		await userEvent.fill(get("control-d"), "typed d");

		const validate = vi.fn(() => null);
		hydrateOnPage(container, FieldSsrFields, { validate });

		const rootA = get("root-a");
		expect(get("control-a").value).toBe("typed a");
		expect(get("control-d").value).toBe("typed d");
		await expect.element(get("value-d")).toHaveTextContent("typed d");
		await expect.element(rootA).toHaveAttribute("data-filled");
		// The adopted text is the baseline, not a change: not dirty, not validated.
		await expect.element(rootA).not.toHaveAttribute("data-dirty");
		await expect.element(get("root-d")).not.toHaveAttribute("data-dirty");
		await expect.element(rootA).not.toHaveAttribute("data-invalid");
		expect(validate).not.toHaveBeenCalled();

		await userEvent.fill(get("control-a"), "edited");
		await expect.element(rootA).toHaveAttribute("data-dirty");
		expect(validate).toHaveBeenCalledTimes(1);
		await userEvent.fill(get("control-a"), "typed a");
		await expect.element(rootA).not.toHaveAttribute("data-dirty");
	});
});
