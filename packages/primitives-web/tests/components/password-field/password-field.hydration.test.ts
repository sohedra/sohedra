// PasswordField's server HTML on the page and its hydration: a revealed field mounts as a password
// and shows text once hydrated, keeps a value filled before hydration, and keeps the Field's id.
import { describe, expect, it } from "vitest";

import { hydrateOnPage, renderOnServer, serverHtmlOnPage } from "../../kit/kit-server.js";
import PasswordFieldDemo from "./fixtures/password-field-demo.svelte";
import PasswordFieldPage from "./fixtures/password-field-page.svelte";

const DEMO = new URL("./fixtures/password-field-demo.svelte", import.meta.url);
const PAGE = new URL("./fixtures/password-field-page.svelte", import.meta.url);

describe("PasswordField hydration", () => {
	it("renders a password input on the server and follows the visibility once hydrated", async () => {
		const container = serverHtmlOnPage(await renderOnServer(DEMO, { defaultRevealed: true }));
		const input = container.querySelector("input")!;
		expect(input.type).toBe("password");

		hydrateOnPage(container, PasswordFieldDemo, { defaultRevealed: true });

		await expect.poll(() => input.type).toBe("text");
	});

	it("keeps a value filled in before hydration and reveals it as text", async () => {
		const container = serverHtmlOnPage(await renderOnServer(DEMO, { defaultRevealed: true }));
		const input = container.querySelector("input")!;
		expect(input.type).toBe("password");
		expect(input.getAttribute("autocomplete")).toBe("current-password");
		// As a password manager fills the input before the page hydrates.
		input.value = "saved";

		hydrateOnPage(container, PasswordFieldDemo, { defaultRevealed: true });

		await expect.poll(() => input.type).toBe("text");
		expect(input.value).toBe("saved");
		expect(input.getAttribute("autocomplete")).toBe("off");
	});

	it("keeps the Field's id on the input, the label and the toggle", async () => {
		const container = serverHtmlOnPage(await renderOnServer(PAGE));
		const serverId = container.querySelector("input")!.id;
		expect(serverId).not.toBe("");

		hydrateOnPage(container, PasswordFieldPage, {});

		await expect.poll(() => container.querySelector("input")!.id).toBe(serverId);
		expect(container.querySelector("label")!.htmlFor).toBe(serverId);
		expect(container.querySelector("button")!.getAttribute("aria-controls")).toBe(serverId);
	});
});
