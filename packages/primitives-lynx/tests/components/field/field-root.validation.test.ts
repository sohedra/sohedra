import { userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import {
	byId,
	confirm,
	drawPhone,
	enter,
	errorText,
	fieldState,
	type FieldPageProps,
	leave,
	tap,
	write,
} from "../../kit/kit-field.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

/** A validator that takes an address, and what it was asked about. */
const address = () =>
	vi.fn((value: unknown) => (String(value).includes("@") ? null : "Not an address"));
/** A validator whose answers the test gives, in the order of the questions. */
function server() {
	const answers: { resolve(error: string | null): void; reject(reason: Error): void }[] = [];
	const validate = vi.fn(
		() =>
			new Promise<string | null>((resolve, reject) => {
				answers.push({ resolve, reject });
			}),
	);
	return { answers, validate };
}

describe("When a field is validated", () => {
	it("is never by itself outside a form", async () => {
		const validate = address();
		await drawPhone({ field: { validate } });
		await userEvent.type(byId("input"), "ada");
		expect([validate.mock.calls, fieldState()]).toEqual([[], "touched dirty filled"]);
	});

	it("is on the form's submit, and with each change after that", async () => {
		const validate = address();
		await drawPhone({ form: {}, field: { validate } });
		await userEvent.type(byId("input"), "ada");
		expect(validate).not.toHaveBeenCalled();
		await tap("submit");
		expect(validate).toHaveBeenCalledTimes(1);
		expect(errorText()).toBe("Not an address");
		await write("ada@");
		await later();
		expect([validate.mock.calls.length, errorText()]).toEqual([2, null]);
		await write("ada");
		expect(errorText()).toBe("Not an address");
	});

	it("is as the user leaves with onBlur, and a mistake goes with the next change", async () => {
		const validate = address();
		await drawPhone({ field: { validate, validationMode: "onBlur" } });
		await enter();
		await write("ada");
		expect(validate).not.toHaveBeenCalled();
		await leave("ada");
		expect(validate.mock.calls).toEqual([["ada", {}]]);
		await enter();
		await write("adam");
		await later();
		expect([validate.mock.calls.length, errorText()]).toEqual([1, null]);
		await leave("adam");
		expect(errorText()).toBe("Not an address");
	});

	it("isn't as the field is turned off, which takes the phone's keyboard from the user", async () => {
		const validate = address();
		const field = { validate, validationMode: "onBlur" } as const;
		const { rerender } = await drawPhone({ field });
		await enter();
		await write("ada");
		await rerender({ field: { ...field, disabled: true } });
		await leave("ada");
		await later();
		expect(validate).not.toHaveBeenCalled();
		expect(fieldState()).toBe("dirty filled disabled");
	});

	it("is once with each change with onChange, the app's own too", async () => {
		const validate = address();
		const { rerender } = await drawPhone({
			value: "a@",
			field: { validate, validationMode: "onChange" },
		});
		expect(validate).not.toHaveBeenCalled();
		await write("a");
		await rerender({ value: "ab@" });
		await tap("clear");
		expect(validate.mock.calls.map(([value]) => value)).toEqual(["a", "ab@", ""]);
	});

	it("is as the form says, unless the field says so itself", async () => {
		const { rerender } = await drawPhone({
			form: { validationMode: "onChange" },
			field: { validate: address() },
		});
		await write("a");
		expect(errorText()).toBe("Not an address");
		await rerender({ field: { validate: address(), validationMode: "onBlur" } });
		await write("a@");
		await write("a");
		await later();
		expect(errorText()).toBeNull();
	});

	it("is with the keyboard's confirm key outside a form, which touches it", async () => {
		await drawPhone({ value: "ada", field: { validate: address() } });
		await enter();
		await confirm("ada");
		expect([errorText(), fieldState()]).toEqual([
			"Not an address",
			"touched filled focused invalid",
		]);
	});

	it("is once for a confirm key that submits the form", async () => {
		const validate = address();
		await drawPhone({ form: {}, value: "ada@", field: { validate } });
		await enter();
		await confirm("ada@");
		await later();
		expect(validate).toHaveBeenCalledTimes(1);
	});

	it("is with the text that the app makes of it as the user leaves", async () => {
		const validate = address();
		const props: FieldPageProps = { field: { validate, validationMode: "onBlur" } };
		const { rerender } = await drawPhone(props);
		await rerender({ input: { onblur: () => void rerender({ value: "ada@b.c" }) } });
		await enter();
		await write(" ada@b.c ");
		await leave(" ada@b.c ");
		await later();
		expect(validate).toHaveBeenLastCalledWith("ada@b.c", expect.anything());
	});
});

describe("What `validate` gets and gives", () => {
	it("gets the value and the values of the form around it", async () => {
		const validate = address();
		await drawPhone({ form: {}, value: "ada@", field: { validate } });
		await tap("submit");
		expect(validate).toHaveBeenCalledExactlyOnceWith("ada@", { email: "ada@" });
	});

	it.each([
		{ result: "Taken", text: "Taken" },
		{ result: ["Too short", "", "No digit"], text: "Too short\nNo digit" },
		{ result: null, text: null },
		{ result: undefined, text: null },
		{ result: "", text: null },
		{ result: [], text: null },
		{ result: [""], text: null },
	])("shows $text for $result", async ({ result, text }) => {
		await drawPhone({ field: { validate: () => result, validationMode: "onChange" } });
		await write("a");
		expect([errorText(), fieldState().endsWith(" valid")]).toEqual([text, text === null]);
	});

	it.each([
		{ validationMode: "onBlur", calls: 0, error: null },
		{ validationMode: "onChange", calls: 1, error: "Taken" },
	] as const)(
		"is asked $calls times about a required value that is missing with $validationMode",
		async ({ validationMode, calls, error }) => {
			const validate = vi.fn(() => "Taken");
			await drawPhone({
				input: { required: true, defaultValue: "a" },
				field: { validate, validationMode },
			});
			await enter();
			await write("");
			await leave("");
			expect(validate).toHaveBeenCalledTimes(calls);
			expect([errorText("missing"), errorText()]).toEqual(["Enter an address", error]);
		},
	);
});

describe("A required field", () => {
	it("isn't wrong while the user never changed it, but is once they took the value out", async () => {
		await drawPhone({ input: { required: true }, field: { validationMode: "onBlur" } });
		await enter();
		await leave("");
		expect(errorText("missing")).toBeNull();
		await enter();
		await write("a");
		await write("");
		await leave("");
		expect([errorText("missing"), fieldState()]).toEqual(["Enter an address", "touched invalid"]);
		await write("a");
		await later();
		expect(errorText("missing")).toBeNull();
	});

	it("goes by the dirty state that the app gives for that", async () => {
		const required = { required: true, defaultValue: "a" };
		const { rerender } = await drawPhone({
			input: required,
			field: { validationMode: "onBlur", dirty: false },
		});
		await write("");
		await leave("");
		expect(errorText("missing")).toBeNull();
		await rerender({ field: { validationMode: "onBlur", dirty: true } });
		await leave("");
		expect(errorText("missing")).toBe("Enter an address");
	});

	it("isn't missing what the user can't give while it is read-only", async () => {
		const { log } = await drawPhone({ form: {}, input: { required: true, readonly: true } });
		await tap("submit");
		expect(log).toEqual(['submit {"email":""}']);
	});
});

describe("A validator that takes its time", () => {
	it("leaves the field neither right nor wrong until it answers", async () => {
		const { answers, validate } = server();
		await drawPhone({ field: { validate, validationMode: "onChange" } });
		await write("a");
		expect(fieldState()).toBe("dirty filled");
		answers[0]!.resolve("Taken");
		await later();
		expect([fieldState(), errorText()]).toEqual(["dirty filled invalid", "Taken"]);
	});

	it("shows its answer about the last text, whichever comes last", async () => {
		const { answers, validate } = server();
		await drawPhone({ field: { validate, validationMode: "onChange" } });
		await write("a");
		await write("ab");
		answers[1]!.resolve("ab is taken");
		await later();
		answers[0]!.resolve("a is taken");
		await later();
		expect(errorText()).toBe("ab is taken");
	});

	it("keeps an error while it looks again, also when it fails", async () => {
		const { answers, validate } = server();
		await drawPhone({ field: { validate, validationMode: "onChange" } });
		await write("a");
		answers[0]!.resolve("Taken");
		await later();
		const unhandled = vi.fn();
		process.on("unhandledRejection", unhandled);
		await write("ab");
		expect(errorText()).toBe("Taken");
		answers[1]!.reject(new Error("Offline"));
		await later();
		await vi.waitFor(() => expect(unhandled).toHaveBeenCalled());
		process.off("unhandledRejection", unhandled);
		expect(errorText()).toBe("Taken");
	});

	it("says nothing once its text field or the whole page has gone", async () => {
		const { answers, validate } = server();
		const { rerender, unmount } = await drawPhone({
			field: { validate, validationMode: "onChange" },
		});
		await write("a");
		await rerender({ hasInput: false });
		answers[0]!.resolve("Taken");
		await later();
		expect(errorText()).toBeNull();
		await rerender({ hasInput: true });
		await write("ab");
		unmount();
		answers[1]!.resolve("Taken");
		await Promise.resolve();
	});
});

describe("validationDebounceTime", () => {
	const wait = (validate: ReturnType<typeof address>): FieldPageProps => ({
		form: {},
		value: "x",
		field: { validate, validationMode: "onChange", validationDebounceTime: 300 },
	});

	it("waits that long after the last change", async () => {
		const validate = address();
		await drawPhone(wait(validate));
		await write("a");
		await later(299);
		await write("ab");
		await later(299);
		expect(validate).not.toHaveBeenCalled();
		await later(1);
		expect(validate.mock.calls.map(([value]) => value)).toEqual(["ab"]);
	});

	it("doesn't wait for an empty text", async () => {
		const validate = address();
		await drawPhone(wait(validate));
		await write("");
		expect(validate).toHaveBeenCalledTimes(1);
	});

	it.each([
		{ what: "the text field goes", end: "remove" },
		{ what: "the form is reset", end: "reset" },
	])("asks nothing once $what", async ({ end }) => {
		const validate = address();
		const { rerender } = await drawPhone(wait(validate));
		await write("a");
		await (end === "reset" ? tap("reset") : rerender({ hasInput: false }));
		await later(300);
		expect(validate).not.toHaveBeenCalled();
	});
});
