// Form's server HTML on the page and its hydration: the server error stays on its field, the ids
// stay, and it hydrates without a mismatch.
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import {
	hydrateOnPage,
	renderOnServer,
	serverHtmlOnPage,
	ssrHydration,
} from "../../kit/kit-server.js";
import FormPage from "./fixtures/form-page.svelte";

const PAGE = new URL("./fixtures/form-page.svelte", import.meta.url);

describe("Form hydration", () => {
	it("keeps the server error on its field through hydration", async () => {
		const container = serverHtmlOnPage(await renderOnServer(PAGE));
		const email = page.elementLocator(container).getByRole("textbox", { name: "Email" });
		await expect.element(email).toHaveAttribute("aria-invalid", "true");

		hydrateOnPage(container, FormPage, {});

		await expect.element(email).toHaveAttribute("aria-invalid", "true");
		await expect.element(email).toHaveAccessibleDescription("Email is already taken.");
	});

	it("keeps the server's ids through hydration", async () => {
		const html = await renderOnServer(PAGE);
		const { before, after } = ssrHydration(FormPage, {}, html);
		const ids = (snapshot: typeof before) => snapshot.map((element) => element.id).filter(Boolean);
		expect(ids(after)).toEqual(expect.arrayContaining(ids(before)));
	});

	it("hydrates with its fields without a warning, keeping the ids and the server error", async () => {
		const props = { errors: { email: "Email is already taken" } };
		const html = await renderOnServer(PAGE, props);
		let form: HTMLFormElement | null = null;
		const { before, after } = ssrHydration(FormPage, props, html, (container) => {
			form = container.querySelector("form");
			expect(container.querySelector('[data-testid="email-error"]')).toHaveTextContent(
				"Email is already taken",
			);
			expect(container.querySelector('input[type="email"]')).toHaveAttribute(
				"aria-invalid",
				"true",
			);
		});

		expect(form).toHaveAttribute("novalidate");
		const tagged = (snapshot: typeof before) =>
			snapshot.filter(({ id }) => id).map(({ tag, id }) => `${tag}#${id}`);
		expect(tagged(before).length).toBeGreaterThan(3);
		expect(tagged(after)).toEqual(tagged(before));
		expect(after.find(({ tag }) => tag === "form")).toEqual(
			before.find(({ tag }) => tag === "form"),
		);
	});
});
