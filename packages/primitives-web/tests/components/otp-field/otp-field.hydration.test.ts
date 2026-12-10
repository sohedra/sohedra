// OTPField's server HTML on the page and its hydration: each slot's character and the hidden input
// before and after, the server's ids kept, and typing after it.
import { describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";

import {
	hydrateOnPage,
	renderOnServer,
	serverHtmlOnPage,
	ssrHydration,
} from "../../kit/kit-server.js";
import OTPFieldDemo from "./fixtures/otp-field-demo.svelte";

const DEMO = new URL("./fixtures/otp-field-demo.svelte", import.meta.url);

const PROPS = { name: "otp", defaultValue: "12", id: "code" };

describe("OTPField hydration", () => {
	it("shows the characters from the server and keeps them through hydration", async () => {
		const container = serverHtmlOnPage(await renderOnServer(DEMO, PROPS));
		const tree = page.elementLocator(container);
		const slots = Array.from(
			container.querySelectorAll<HTMLInputElement>('input:not([aria-hidden="true"])'),
		);
		const hidden = container.querySelector<HTMLInputElement>('input[name="otp"]')!;
		expect(slots.map((input) => input.value)).toEqual(["1", "2", "", "", "", ""]);
		expect(hidden.value).toBe("12");

		hydrateOnPage(container, OTPFieldDemo, PROPS);

		const hydrated = tree.getByRole("textbox").elements() as HTMLInputElement[];
		expect(hydrated).toEqual(slots);
		expect(hydrated.map((input) => input.value)).toEqual(["1", "2", "", "", "", ""]);

		await userEvent.click(tree.getByRole("textbox").nth(2));
		await userEvent.keyboard("3");
		expect(hydrated.map((input) => input.value)).toEqual(["1", "2", "3", "", "", ""]);
		expect(hidden.value).toBe("123");
	});

	it("keeps the server's ids through hydration", async () => {
		const html = await renderOnServer(DEMO, PROPS);
		const { before, after } = ssrHydration(OTPFieldDemo, PROPS, html);
		const ids = (snapshot: typeof before) => snapshot.map((element) => element.id).filter(Boolean);
		expect(ids(after)).toEqual(expect.arrayContaining(ids(before)));
	});
});
