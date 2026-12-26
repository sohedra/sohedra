// Form on Lynx: a submit Button, the keyboard's confirm key and `submit()` submit it. An invalid one
// calls nothing and focuses its first invalid field; a reset puts every control back.
import { fireEvent, hostApp, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import type { FormActions } from "../../../src/index.js";
import FormDemo from "./fixtures/form-demo.svelte";

const submitted = () => screen.getByTestId("submitted").text;
const tap = (id: string) => userEvent.tap(screen.getByTestId(id));

/** Gives every field a value the form takes. */
async function fill() {
	await userEvent.type(screen.getByTestId("name"), "Ada");
	await tap("terms");
}

describe("Form", () => {
	it("submits nothing while a field is invalid, and focuses the first", async () => {
		await render(FormDemo);
		const focused = vi.fn();
		hostApp.answer("focus", focused);
		await tap("submit");
		expect(submitted()).toBe("nothing");
		expect(screen.getByTestId("name-missing").text).toBe("Enter a name");
		expect(screen.getByTestId("terms-missing").text).toBe("Accept the terms");
		expect(focused.mock.calls[0]![1]).toBe(screen.getByTestId("name"));
	});

	it("gives a submit Button's press the values by name", async () => {
		await render(FormDemo);
		await fill();
		await tap("submit");
		expect(submitted()).toBe('{"name":"Ada","email":"a@b.c","terms":true}');
	});

	it("submits on the keyboard's confirm key", async () => {
		await render(FormDemo);
		await fill();
		const name = screen.getByTestId("name");
		expect(name.attribute("confirm-type")).toBe("go");
		await fireEvent(name, "confirm", { value: "Ada" });
		expect(submitted()).toContain("Ada");
	});

	it("keeps an error of validate until the value is right", async () => {
		await render(FormDemo);
		await fill();
		const email = screen.getByTestId("email");
		await userEvent.clear(email);
		await userEvent.type(email, "ab");
		await tap("submit");
		expect(submitted()).toBe("nothing");
		expect(screen.getByTestId("email-error").text).toBe("Not an address");
		await userEvent.type(email, "@");
		await expect.poll(() => screen.queryByTestId("email-error")).toBeNull();
		await tap("submit");
		expect(submitted()).toContain("ab@");
	});

	it("shows errors that come back after a submit, until their field changes", async () => {
		const { rerender } = await render(FormDemo);
		await fill();
		await tap("submit");
		await rerender({ errors: { email: "Taken" } });
		expect(screen.getByTestId("email-error").text).toBe("Taken");
		await userEvent.type(screen.getByTestId("email"), "d");
		await expect.poll(() => screen.queryByTestId("email-error")).toBeNull();
	});

	it("puts every control back with a reset Button", async () => {
		await render(FormDemo);
		await tap("submit");
		await fill();
		await userEvent.type(screen.getByTestId("email"), "d");
		await tap("reset");
		expect(screen.getByTestId("name").text).toBe("");
		expect(screen.getByTestId("email").text).toBe("a@b.c");
		expect(screen.getByTestId("terms").attribute("accessibility-traits")).toBe("button");
		expect(screen.queryByTestId("name-missing")).toBeNull();
	});

	it("submits and resets from code", async () => {
		const actions: Partial<FormActions> = {};
		await render(FormDemo, { props: { actions } });
		await fill();
		actions.submit!();
		await expect.poll(submitted).toContain("Ada");
		actions.reset!();
		await expect.poll(() => screen.getByTestId("name").text).toBe("");
	});
});
