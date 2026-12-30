import { resetLogs } from "@sohedra/primitives-core/foundation/kernel";
import { render } from "@sohedra/svelte-lynx/testing";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
	byId,
	classesOf,
	drawDesktop,
	drawPhone,
	edit,
	fieldState,
	isRevealed,
	isShown,
	password,
	tap,
} from "../../kit/kit-password-field.js";
import PasswordFieldOrphan from "./fixtures/password-field-orphan.svelte";

afterEach(() => {
	vi.restoreAllMocks();
	resetLogs();
});

describe("What a password shows", () => {
	it("is hidden at first, unless the app says otherwise, and follows the app", async () => {
		const { log, rerender } = await drawPhone({ revealed: false });
		expect(isRevealed()).toBe(false);
		expect(classesOf("group")).not.toContain("ui-revealed");
		await rerender({ revealed: true });
		expect(isRevealed()).toBe(true);
		expect(classesOf("group")).toContain("ui-revealed");
		expect(classesOf("input")).toContain("ui-revealed");
		expect(log).toEqual([]);
	});

	it("starts as the default says", async () => {
		await drawPhone({ defaultRevealed: true });
		expect(isRevealed()).toBe(true);
	});

	it("is hidden as the form is sent, and is as at first again with a reset", async () => {
		const { log } = await drawPhone({ defaultRevealed: true, value: "abc" });
		await tap("submit");
		expect(isRevealed()).toBe(false);
		await tap("reset");
		expect(isRevealed()).toBe(true);
		expect(log).toEqual(["hide form-submit", 'submit {"password":"abc"}', "reveal form-reset"]);
	});

	it("stays as the form is sent where the app refuses that", async () => {
		await drawPhone({ defaultRevealed: true, onRevealedChange: (_, details) => details.cancel() });
		await tap("submit");
		expect(isRevealed()).toBe(true);
	});

	it("tells an app that keeps it itself of each submit and reset, and one that doesn't of changes", async () => {
		const kept = await drawPhone({ revealed: false, isRefused: true });
		await tap("submit");
		await tap("reset");
		expect(kept.log.filter((entry) => entry.startsWith("hide"))).toEqual([
			"hide form-submit",
			"hide form-reset",
		]);
		kept.unmount();
		const { log } = await drawPhone();
		await tap("submit");
		await tap("reset");
		expect(log.filter((entry) => entry.startsWith("hide"))).toEqual([]);
	});

	it("is hidden with the form also for an input that came later", async () => {
		const { rerender } = await drawPhone({ isInputShown: false });
		await rerender({ isInputShown: true });
		await tap("toggle");
		expect(isRevealed()).toBe(true);
		await tap("submit");
		expect(isRevealed()).toBe(false);
	});
});

describe("A password's input", () => {
	it("is typed in as the app says, which may take no change", async () => {
		const { log } = await drawPhone({
			value: "abc",
			onValueChange: (next, details) => {
				if (next.includes(" ")) {
					details.cancel();
				}
			},
		});
		await edit("abc ");
		expect(password()).toBe("abc");
		await edit("abcd");
		expect(password()).toBe("abcd");
		expect(log).toEqual(["typed 4", "typed 4"]);
	});

	it("keeps a long password whole, and corrects nothing", async () => {
		await drawPhone();
		expect(Number(byId("input").attribute("maxlength"))).toBeGreaterThan(1000);
		expect(byId("input").attribute("ios-auto-correct")).toBe(false);
		expect(byId("input").attribute("ios-spell-check")).toBe(false);
	});

	it("keeps the text typed as it is revealed, and goes on", async () => {
		await drawPhone();
		await edit("abc");
		await tap("toggle");
		await edit("abcd");
		await tap("toggle");
		expect(password()).toBe("abcd");
	});

	it("tells its field of the user, of a text and of a change", async () => {
		const { phone } = await drawPhone();
		await phone.tap(byId("label"));
		expect(phone.keyboard).toBe("input");
		expect(fieldState()).toBe("focused");
		await edit("abc");
		expect(fieldState()).toBe("dirty filled focused");
		await phone.tap(byId("toggle"));
		expect(fieldState()).toBe("dirty filled focused");
		await phone.tap(byId("page"));
		expect(fieldState()).toBe("touched dirty filled");
		expect(classesOf("group")).toContain("ui-touched");
	});

	it("is checked as the user leaves it in onBlur mode, not as they press the toggle", async () => {
		const validate = vi.fn((text: unknown) => (String(text).length < 8 ? "Too short" : null));
		const { phone } = await drawPhone({ field: { validationMode: "onBlur", validate } });
		await phone.tap(byId("input"));
		await edit("abc");
		await phone.tap(byId("toggle"));
		expect(validate).not.toHaveBeenCalled();
		await phone.tap(byId("page"));
		expect(validate).toHaveBeenCalledOnce();
		expect(byId("error").text).toBe("Too short");
	});

	it("holds its form back while it is missing, but not while it is read-only", async () => {
		const { log, phone, rerender } = await drawPhone({ input: { required: true } });
		await phone.tap(byId("submit"));
		expect(isShown("missing")).toBe(true);
		expect(phone.keyboard).toBe("input");
		await rerender({ input: { required: true, readonly: true } });
		await phone.tap(byId("submit"));
		expect(log).toContain('submit {"password":""}');
	});

	it("goes back to its default with the form, without telling of a change", async () => {
		const { log } = await drawPhone({ defaultValue: "abc" });
		await edit("abcd");
		log.length = 0;
		await tap("reset");
		expect(password()).toBe("abc");
		expect(log).toEqual([]);
	});

	it("is sent by the keyboard's confirm key", async () => {
		const { log, desktop } = await drawDesktop({ value: "abc" });
		expect(byId("input").attribute("confirm-type")).toBe("go");
		await desktop.press("Enter");
		expect(log).toEqual(['submit {"password":"abc"}']);
	});
});

describe("PasswordField's errors", () => {
	it.each(["Group", "Input", "Toggle", "ToggleIndicator"] as const)(
		"name the root that PasswordField.%s needs",
		async (part) => {
			await expect(render(PasswordFieldOrphan, { props: { part } })).rejects.toThrow(
				`<PasswordField.${part}> must be placed within <PasswordField.Root>`,
			);
		},
	);
});
