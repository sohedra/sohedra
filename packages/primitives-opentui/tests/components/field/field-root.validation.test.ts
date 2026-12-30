import type { ComponentProps } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import { drawScreen } from "../../kit/kit-screen.svelte.js";
import FieldApp from "./fixtures/field-app.svelte";

type AppProps = ComponentProps<typeof FieldApp>;

async function draw(props: AppProps = {}) {
	const screen = await drawScreen(FieldApp, props);
	return {
		...screen,
		/** Types `text` in the empty or filled field. */
		write: async (text: string) => {
			await screen.focus("address");
			await screen.type(text);
		},
		leave: () => screen.focus("elsewhere"),
		error: () => screen.linesOf("error")?.join("|") ?? null,
		validity: () =>
			screen
				.linesOf("field says")![0]!
				.split(" ")
				.find((word) => word.endsWith("valid")) ?? "unknown",
	};
}

/** A validator whose answers the test gives, one for each call, in any order. */
function answered() {
	const answers: ((message: string | null) => void)[] = [];
	const failures: ((error: Error) => void)[] = [];
	const validate = vi.fn(
		(_value: unknown) =>
			new Promise<string | null>((resolve, reject) => {
				answers.push(resolve);
				failures.push(reject);
			}),
	);
	return { validate, answers, failures };
}

const needsAt = (value: unknown) => (String(value).includes("@") ? null : "No address");

describe("Field.Root validation", () => {
	describe("by default", () => {
		it("waits for a submit, and then goes with each change", async () => {
			const { write, press, leave, error, validity } = await draw({
				inForm: true,
				field: { validate: needsAt },
			});
			await write("a");
			await leave();
			expect(error()).toBeNull();
			await write("b");
			await press("Enter");
			expect(error()).toBe("No address");
			await write("@");
			expect(error()).toBeNull();
			expect(validity()).toBe("valid");
			await press("Back");
			expect(error()).toBe("No address");
		});
	});

	describe("with onChange", () => {
		it("goes with each change, with the value and the form's values", async () => {
			const validate = vi.fn(needsAt);
			const { write, error } = await draw({
				inForm: true,
				field: { name: "address", validationMode: "onChange", validate },
			});
			await write("a@");
			expect(validate.mock.calls).toEqual([
				["a", { address: "a" }],
				["a@", { address: "a@" }],
			]);
			expect(error()).toBeNull();
		});

		it("goes once when the app changes the value", async () => {
			const validate = vi.fn(needsAt);
			const { props, act, error } = await draw({
				value: "a@",
				field: { validationMode: "onChange", validate },
			});
			props.value = "b";
			await act();
			expect(validate).toHaveBeenCalledTimes(1);
			expect(error()).toBe("No address");
		});
	});

	describe("with onBlur", () => {
		it("goes as the user leaves, and is taken back with a change that brings a missing value", async () => {
			const { props, act, write, press, leave, validity } = await draw({
				field: { validationMode: "onBlur" },
				control: { required: true },
			});
			await write("a");
			await press("Back");
			expect(validity()).toBe("unknown");
			await leave();
			expect(validity()).toBe("invalid");
			await write("b");
			expect(validity()).toBe("valid");
			props.value = "";
			await act();
			expect(validity()).toBe("valid");
		});

		it("doesn't miss a value that the user passed by", async () => {
			const { focus, leave, validity } = await draw({
				field: { validationMode: "onBlur" },
				control: { required: true },
			});
			await focus("address");
			await leave();
			expect(validity()).toBe("valid");
		});

		it("takes the text that the app's own blur handler makes of it", async () => {
			const validate = vi.fn((value: unknown) => (value === "a" ? null : "Not trimmed"));
			const { props, write, leave, error } = await draw({
				field: { validationMode: "onBlur", validate },
				control: { onBlur: () => void (props.value = "a") },
			});
			await write("a ");
			await leave();
			expect(validate).toHaveBeenLastCalledWith("a", {});
			expect(error()).toBeNull();
		});

		it("doesn't go when the field is disabled under the user", async () => {
			const validate = vi.fn(() => "No");
			const { props, act, write } = await draw({ field: { validationMode: "onBlur", validate } });
			await write("a");
			props.field = { validationMode: "onBlur", validate, disabled: true };
			await act();
			expect(validate).not.toHaveBeenCalled();
		});
	});

	it("runs validate only once a required value is there", async () => {
		const validate = vi.fn(() => "No");
		const { props, act, app, error } = await draw({
			control: { required: true },
			field: { validate },
		});
		await act(app.validate);
		expect(validate).not.toHaveBeenCalled();
		props.value = "a";
		await act();
		await act(app.validate);
		expect(error()).toBe("No");
	});

	it("is valid when validate says nothing: null, an empty text, or a list of nothing", async () => {
		let answer: string | string[] | null = "No";
		const { app, act, validity } = await draw({ field: { validate: () => answer } });
		for (answer of [null, "", [], ["", ""]]) {
			await act(app.validate);
			expect(validity()).toBe("valid");
		}
		answer = ["", "No"];
		await act(app.validate);
		expect(validity()).toBe("invalid");
	});

	describe("a validator that answers later", () => {
		it("leaves the field neither valid nor invalid until it does", async () => {
			const { validate, answers } = answered();
			const { app, act, validity, error } = await draw({ field: { validate } });
			await act(app.validate);
			expect(validity()).toBe("unknown");
			await act(() => answers[0]!("Taken"));
			expect(validity()).toBe("invalid");
			expect(error()).toBe("Taken");
		});

		it("answers only for the value the field still has", async () => {
			const { validate, answers } = answered();
			const { write, act, error, validity } = await draw({
				field: { validationMode: "onChange", validate },
			});
			await write("ab");
			await act(() => answers[1]!("ab is taken"));
			await act(() => answers[0]!(null));
			expect(error()).toBe("ab is taken");
			await write("c");
			await act(() => answers[2]!(null));
			expect(validity()).toBe("valid");
		});

		it("that fails leaves the error that was there", async () => {
			const { validate, answers, failures } = answered();
			const failed = vi.fn();
			process.once("unhandledRejection", failed);
			const { write, act, error } = await draw({ field: { validationMode: "onChange", validate } });
			await write("a");
			await act(() => answers[0]!("Taken"));
			await write("b");
			await act(() => failures[1]!(new Error("offline")));
			await vi.waitFor(() => expect(failed).toHaveBeenCalled());
			expect(error()).toBe("Taken");
		});

		it.each(["mounted", "fieldMounted"] as const)(
			"is ignored once the control or the field is gone (%s)",
			async (gone) => {
				const { validate, answers } = answered();
				const { props, app, act, linesOf } = await draw({ field: { validate } });
				await act(app.validate);
				props[gone] = false;
				await act();
				await act(() => answers[0]!("Taken"));
				expect(linesOf("error")).toBeNull();
			},
		);
	});

	describe("with a debounce", () => {
		afterEach(() => void vi.useRealTimers());

		const field = { validationMode: "onChange", validationDebounceTime: 100 } as const;
		const wait = (ms: number) => () => vi.advanceTimersByTime(ms);
		/** The app, with a clock that `wait` moves. */
		const drawTimed = async (props: AppProps) => {
			const screen = await draw(props);
			vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
			return screen;
		};

		it("goes once, that long after the last change", async () => {
			const validate = vi.fn(needsAt);
			const { write, act, error } = await drawTimed({ field: { ...field, validate } });
			await write("a");
			await act(wait(60));
			await write("b");
			await act(wait(60));
			expect(validate).not.toHaveBeenCalled();
			await act(wait(40));
			expect(validate).toHaveBeenCalledExactlyOnceWith("ab", {});
			expect(error()).toBe("No address");
		});

		it("goes at once for an emptied field", async () => {
			const { write, press, act, error } = await drawTimed({
				field: { ...field, validate: needsAt },
			});
			await write("a");
			await press("Back");
			expect(error()).toBe("No address");
			await act(wait(100));
			expect(error()).toBe("No address");
		});

		it("doesn't go any more once the control or the field is gone, or the form is reset", async () => {
			const validate = vi.fn(needsAt);
			const { props, app, write, act } = await drawTimed({
				inForm: true,
				field: { ...field, validate },
			});
			await write("a");
			await act(app.reset);
			await act(wait(200));
			await write("b");
			props.mounted = false;
			await act();
			await act(wait(200));
			props.mounted = true;
			await act();
			await write("c");
			props.fieldMounted = false;
			await act();
			await act(wait(200));
			expect(validate).not.toHaveBeenCalled();
		});
	});
});
