// Field.Control in a form: Enter and implicit submission, a plain `<form>` without Form (submit,
// reset), server errors, a reset's effect on validation, and validation timing.
import { flushSync, mount, unmount } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import {
	blur,
	byTestId,
	change,
	click,
	createDeferredValidator,
	flushMicrotasks,
	focus,
} from "./field-test-utils.js";
import FieldControlInForm from "./fixtures/field-control-in-form.svelte";
import FieldEmailInForm from "./fixtures/field-email-in-form.svelte";
import FieldFixture from "./fixtures/field-fixture.svelte";
import FieldInFormFixture from "./fixtures/field-in-form.svelte";

const minLength = (value: unknown) => (String(value).length < 3 ? "too short" : null);
const button = (name: string) => page.getByRole("button", { name }).element() as HTMLElement;

describe("Field.Control", () => {
	const root = () => byTestId("root");
	const control = () => byTestId<HTMLInputElement>("control");

	// In a Form, Enter waits a task: the Form's submit (which validates every field) comes first,
	// and the control validates itself only when no submit followed.
	it("validates once when Enter implicitly submits a form", async () => {
		const validate = vi.fn(() => null);
		const handleSubmit = vi.fn();

		await render(FieldControlInForm, {
			root: { validate },
			control: { defaultValue: "a" },
			onSubmit: handleSubmit,
		});

		await userEvent.type(page.getByTestId("control"), "[Enter]");
		await new Promise((resolve) => setTimeout(resolve));

		expect(validate).toHaveBeenCalledTimes(1);
		expect(handleSubmit).toHaveBeenCalledTimes(1);
	});

	it("validates when Enter does not implicitly submit the form", async () => {
		const validate = vi.fn(() => null);
		const handleSubmit = vi.fn();

		await render(FieldControlInForm, {
			root: { validate },
			control: { defaultValue: "a" },
			submitButton: "none",
			extraInput: true,
			onSubmit: handleSubmit,
		});

		await userEvent.type(page.getByTestId("control"), "[Enter]");

		await vi.waitFor(() => expect(validate).toHaveBeenCalledTimes(1));
		expect(handleSubmit).not.toHaveBeenCalled();
	});

	it("validates when a disabled submit button blocks implicit submission", async () => {
		const validate = vi.fn(() => null);
		const handleSubmit = vi.fn();

		await render(FieldControlInForm, {
			root: { validate },
			control: { defaultValue: "a" },
			submitButton: "disabled",
			onSubmit: handleSubmit,
		});

		await userEvent.type(page.getByTestId("control"), "[Enter]");

		await vi.waitFor(() => expect(validate).toHaveBeenCalledTimes(1));
		expect(handleSubmit).not.toHaveBeenCalled();
	});

	it("validates the latest value when Enter does not submit the form", async () => {
		const validate = vi.fn((_value: unknown) => null);

		await render(FieldControlInForm, {
			initial: "a",
			root: { validate },
			submitButton: "none",
			extraInput: true,
			clearOnKeyDown: true,
		});

		focus(control());
		control().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
		flushSync();

		await vi.waitFor(() => expect(validate).toHaveBeenCalledTimes(1));
		expect(validate.mock.lastCall?.[0]).toBe("");
	});

	// In a plain `<form>`, without a Form, Enter validates right away and the browser then submits
	// implicitly.
	it("validates once when Enter implicitly submits a plain form", async () => {
		const validate = vi.fn(() => null);
		const handleSubmit = vi.fn();

		await render(FieldInFormFixture, {
			initial: "a",
			root: { validate },
			onSubmit: handleSubmit,
		});

		await userEvent.type(page.getByTestId("control"), "[Enter]");

		expect(validate).toHaveBeenCalledTimes(1);
		expect(handleSubmit).toHaveBeenCalledTimes(1);
	});

	it("validates when Enter does not implicitly submit a plain form", async () => {
		const validate = vi.fn(() => null);
		const handleSubmit = vi.fn();

		await render(FieldInFormFixture, {
			initial: "a",
			root: { validate },
			submitButton: "none",
			extraInput: true,
			onSubmit: handleSubmit,
		});

		await userEvent.type(page.getByTestId("control"), "[Enter]");

		expect(validate).toHaveBeenCalledTimes(1);
		expect(handleSubmit).not.toHaveBeenCalled();
	});

	it("validates when a disabled submit button blocks implicit submission of a plain form", async () => {
		const validate = vi.fn(() => null);
		const handleSubmit = vi.fn();

		await render(FieldInFormFixture, {
			initial: "a",
			root: { validate },
			submitButton: "disabled",
			onSubmit: handleSubmit,
		});

		await userEvent.type(page.getByTestId("control"), "[Enter]");

		expect(validate).toHaveBeenCalledTimes(1);
		expect(handleSubmit).not.toHaveBeenCalled();
	});

	// A field in a plain `<form>`, without Form.
	describe("in a plain form", () => {
		it("validates, sets aria-invalid and shows errors without Sohedra's Form", async () => {
			await render(FieldInFormFixture, {
				initial: "",
				root: { name: "email", validationMode: "onBlur" },
				control: { type: "email" },
				errors: [{}],
			});

			focus(control());
			change(control(), "nope");
			blur(control());

			expect(root()).toHaveAttribute("data-invalid", "");
			expect(control()).toHaveAttribute("aria-invalid", "true");
			expect(byTestId("error")).toHaveTextContent(control().validationMessage);
		});

		it("submits the control's name and value", async () => {
			const onSubmit = vi.fn((event: SubmitEvent) =>
				new FormData(event.currentTarget as HTMLFormElement).get("email"),
			);

			await render(FieldInFormFixture, {
				initial: "one@example.com",
				root: { name: "email" },
				onSubmit,
			});

			await userEvent.click(page.getByRole("button", { name: "submit" }));

			expect(onSubmit.mock.results.at(-1)?.value).toBe("one@example.com");
		});

		describe("reset", () => {
			async function reset() {
				byTestId<HTMLFormElement>("form").reset();
				// The control resets a task after the `reset` event, once the browser reset the input.
				await new Promise((resolve) => setTimeout(resolve, 0));
				flushSync();
			}

			it("restores defaultValue and writes it through bind:value, without onValueChange", async () => {
				const onValueChange = vi.fn();
				await render(FieldInFormFixture, { control: { defaultValue: "start" }, onValueChange });

				change(control(), "edited");
				expect(byTestId("value")).toHaveTextContent("edited");
				onValueChange.mockClear();

				await reset();

				expect(control()).toHaveValue("start");
				expect(byTestId("value")).toHaveTextContent("start");
				expect(onValueChange).not.toHaveBeenCalled();
			});

			it("clears dirty when the reset value is the initial value", async () => {
				await render(FieldInFormFixture, { control: { defaultValue: "start" } });

				change(control(), "edited");
				expect(root()).toHaveAttribute("data-dirty", "");

				await reset();

				expect(root()).not.toHaveAttribute("data-dirty");
				expect(root()).toHaveAttribute("data-filled", "");
			});

			it("keeps touched, as the original only clears it through the touched prop", async () => {
				await render(FieldInFormFixture, { control: { defaultValue: "start" } });

				focus(control());
				blur(control());
				expect(root()).toHaveAttribute("data-touched", "");

				await reset();

				expect(root()).toHaveAttribute("data-touched", "");
			});

			it("leaves no error for the previous value", async () => {
				await render(FieldInFormFixture, {
					root: { validationMode: "onChange", validate: minLength },
					control: { defaultValue: "start" },
					errors: [{}],
				});

				change(control(), "ab");
				expect(byTestId("error")).toHaveTextContent("too short");

				await reset();

				expect(page.getByTestId("error").query()).toBe(null);
				expect(control()).not.toHaveAttribute("aria-invalid");
				expect(control().validationMessage).toBe("");
			});

			// A reset drops pending validation and leaves the field neutral; it doesn't validate the
			// reset value.
			it("ignores an async result for the previous value and stays neutral", async () => {
				const { validate: deferred, byValue } = createDeferredValidator();
				const validate = vi.fn(deferred);
				await render(FieldInFormFixture, {
					root: { validationMode: "onChange", validate },
					control: { defaultValue: "start" },
					errors: [{}],
				});

				change(control(), "ab");
				await reset();

				byValue.ab("too short");
				await flushMicrotasks();

				expect(validate).toHaveBeenCalledTimes(1);
				expect(page.getByTestId("error").query()).toBe(null);
				expect(root()).not.toHaveAttribute("data-valid");
				expect(root()).not.toHaveAttribute("data-invalid");
			});

			it("does not reset after the reset is canceled", async () => {
				await render(FieldInFormFixture, { control: { defaultValue: "start" } });

				change(control(), "edited");
				byTestId("form").addEventListener("reset", (event) => event.preventDefault(), {
					once: true,
				});

				await reset();

				expect(control()).toHaveValue("edited");
				expect(byTestId("value")).toHaveTextContent("edited");
			});
		});
	});
});

describe("Field (Sohedra)", () => {
	const root = () => byTestId("root");
	const control = () => byTestId<HTMLInputElement>("control");

	describe("form errors", () => {
		it.each(["onBlur", "onSubmit"] as const)(
			"turns a server error valid once the user types in %s mode",
			async (validationMode) => {
				await render(FieldEmailInForm, {
					errors: { email: "Already taken" },
					root: { validationMode },
				});

				expect(root()).toHaveAttribute("data-invalid");
				expect(byTestId("error")).toHaveTextContent("Already taken");
				expect(control()).toHaveAttribute("aria-invalid", "true");

				change(control(), "other@example.com");

				expect(root()).toHaveAttribute("data-valid");
				expect(page.getByTestId("error").query()).toBe(null);
				expect(control()).not.toHaveAttribute("aria-invalid");
			},
		);

		it("revalidates on change after the first submit in onSubmit mode", async () => {
			const validate = vi.fn((value: unknown) => (value === "bad" ? "Bad value" : null));
			await render(FieldEmailInForm, { root: { validate } });

			change(control(), "bad");
			expect(validate).not.toHaveBeenCalled();

			click(button("submit"));
			expect(validate).toHaveBeenLastCalledWith("bad", { email: "bad" });
			expect(byTestId("error")).toHaveTextContent("Bad value");

			change(control(), "good");
			expect(validate).toHaveBeenLastCalledWith("good", { email: "good" });
			expect(page.getByTestId("error").query()).toBe(null);

			change(control(), "bad");
			expect(byTestId("error")).toHaveTextContent("Bad value");
		});
	});

	describe("form reset", () => {
		async function reset() {
			byTestId<HTMLFormElement>("form").reset();
			// The control resets a task after the `reset` event, once the browser reset the input.
			await new Promise((resolve) => setTimeout(resolve, 0));
			flushSync();
		}

		it("leaves no stale onBlur error, clears dirty and keeps touched", async () => {
			await render(FieldInFormFixture, {
				root: { validationMode: "onBlur" },
				control: { required: true, defaultValue: "" },
				errors: [{}],
			});

			focus(control());
			change(control(), "a");
			change(control(), "");
			blur(control());
			expect(root()).toHaveAttribute("data-invalid");
			expect(root()).toHaveAttribute("data-touched");

			await reset();

			expect(root()).not.toHaveAttribute("data-invalid");
			expect(root()).not.toHaveAttribute("data-valid");
			expect(root()).not.toHaveAttribute("data-dirty");
			expect(root()).toHaveAttribute("data-touched");
			expect(page.getByTestId("error").query()).toBe(null);
			expect(control()).not.toHaveAttribute("aria-invalid");

			// `valueMissing` stays quiet until the user changes the value again.
			focus(control());
			blur(control());
			expect(root()).not.toHaveAttribute("data-invalid");
		});

		it("clears the field's form errors", async () => {
			await render(FieldEmailInForm, { errors: { email: "Already taken" } });
			expect(root()).toHaveAttribute("data-invalid");

			control().form!.reset();
			await new Promise((resolve) => setTimeout(resolve, 0));
			flushSync();

			expect(root()).not.toHaveAttribute("data-invalid");
			expect(page.getByTestId("error").query()).toBe(null);
		});

		it("resets inside a shadow root", async () => {
			const host = document.body.appendChild(document.createElement("div"));
			const shadow = host.attachShadow({ mode: "open" });
			const app = mount(FieldInFormFixture, {
				target: shadow.appendChild(document.createElement("div")),
				props: { control: { defaultValue: "start" } },
			});
			flushSync();
			try {
				const get = <E extends HTMLElement>(id: string) =>
					shadow.querySelector<E>(`[data-testid="${id}"]`)!;
				change(get("control"), "edited");
				expect(get("value")).toHaveTextContent("edited");
				expect(get("root")).toHaveAttribute("data-dirty");

				get<HTMLFormElement>("form").reset();
				await new Promise((resolve) => setTimeout(resolve, 0));
				flushSync();

				expect(get("control")).toHaveValue("start");
				expect(get("value")).toHaveTextContent("start");
				expect(get("root")).not.toHaveAttribute("data-dirty");
			} finally {
				void unmount(app);
				host.remove();
			}
		});

		it("drops a pending debounced validation", async () => {
			vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
			try {
				const validate = vi.fn(() => "error");
				await render(FieldInFormFixture, {
					root: { validationMode: "onChange", validationDebounceTime: 100, validate },
					control: { defaultValue: "start" },
					errors: [{}],
				});

				change(control(), "edited");
				byTestId<HTMLFormElement>("form").reset();
				vi.advanceTimersByTime(1);
				flushSync();
				vi.advanceTimersByTime(200);
				flushSync();

				expect(validate).not.toHaveBeenCalled();
				expect(control()).toHaveValue("start");
				expect(page.getByTestId("error").query()).toBe(null);
			} finally {
				vi.useRealTimers();
			}
		});
	});

	describe("validation timing", () => {
		beforeEach(() => {
			vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
		});

		afterEach(() => {
			vi.useRealTimers();
		});

		it("marks the field touched when Enter is pressed", async () => {
			await render(FieldFixture);

			focus(control());
			control().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
			flushSync();

			expect(root()).toHaveAttribute("data-touched");
		});

		it("validates an empty value right away, without the debounce", async () => {
			const validate = vi.fn(() => null);
			await render(FieldFixture, {
				root: { validationMode: "onChange", validationDebounceTime: 100, validate },
			});

			change(control(), "a");
			expect(validate).not.toHaveBeenCalled();

			change(control(), "");
			expect(validate).toHaveBeenCalledTimes(1);
			expect(validate).toHaveBeenLastCalledWith("", {});

			vi.advanceTimersByTime(200);
			flushSync();
			expect(validate).toHaveBeenCalledTimes(1);
		});
	});

	describe("async validation", () => {
		it("ignores a stale result after the value changed again", async () => {
			const resolvers: Record<string, (value: string | null) => void> = {};
			const validate = (value: unknown) =>
				new Promise<string | null>((resolve) => {
					resolvers[String(value)] = resolve;
				});
			await render(FieldFixture, { root: { validationMode: "onChange", validate }, errors: [{}] });

			change(control(), "first");
			change(control(), "second");
			resolvers.second!(null);
			await flushMicrotasks();
			resolvers.first!("stale");
			await flushMicrotasks();

			expect(root()).toHaveAttribute("data-valid");
			expect(page.getByTestId("error").query()).toBe(null);
		});
	});
});
