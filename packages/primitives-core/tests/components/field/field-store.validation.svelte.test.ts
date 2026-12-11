// FieldValidation: native constraints and the user's validator, sync and async, revalidation
// while the user fixes a field, debounce on the fake clock, and stale results dropped.

import { describe, expect, it, type Mock, vi } from "vitest";

import {
	type FieldValidateResult,
	FieldValidation,
	type FieldValidationView,
} from "../../../src/components/field/index.js";
import {
	DEFAULT_VALIDITY_STATE,
	type FieldValidityData,
	type FieldValidityFlags,
	type FormValidationMode,
	type NativeValidity,
	type ValidityFlag,
	type ValiditySource,
} from "../../../src/foundation/form/index.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";

type Flags = Partial<Record<ValidityFlag, boolean>>;

/**
 * A native input as the platform would read it: constraint flags and their message, plus the
 * custom validity the store installs. `foreign` is a custom error another input set (it survives
 * `clearCustomError`).
 */
class FakeSource implements ValiditySource {
	present = true;
	willValidate = true;
	flags: Flags = {};
	message = "";
	custom = "";
	foreign = "";
	log: string[] = [];

	read = vi.fn((): NativeValidity | null => {
		if (!this.present) {
			return null;
		}
		const customMessage = this.custom || this.foreign;
		const state = { ...DEFAULT_VALIDITY_STATE, ...this.flags } as Record<
			keyof FieldValidityFlags,
			boolean
		>;
		state.customError = customMessage !== "";
		state.valid = !Object.entries(state).some(([key, value]) => key !== "valid" && value);
		return {
			state,
			message: this.message || customMessage,
			willValidate: this.willValidate,
		};
	});

	setCustomError = vi.fn((message: string) => {
		this.log.push(`set:${message}`);
		this.custom = message;
	});

	clearCustomError = vi.fn(() => {
		this.log.push("clear");
		this.custom = "";
	});

	/** Sets the native constraint flags and the message the platform reports for them. */
	native(flags: Flags, message = "") {
		this.flags = flags;
		this.message = message;
	}
}

type Validate = (value: unknown) => FieldValidateResult | Promise<FieldValidateResult>;

/** A field as the store sees it, with what the test changes. */
interface FakeField extends FieldValidationView {
	valid: boolean | null;
	validationMode: FormValidationMode;
	validationDebounceTime: number;
	markedDirty: boolean;
	validityData: FieldValidityData;
	/** What `shouldValidateOnChange()` returns. */
	validateOnChange: boolean;
	runValidate: Mock<Validate>;
	publish: Mock<(data: FieldValidityData) => void>;
}

/**
 * The store over a field whose `publish` writes back (so `valid` follows the published state), on
 * a fake scheduler for the debounce.
 */
function setup() {
	const source = new FakeSource();
	const host: FakeField = {
		valid: null as boolean | null,
		validationMode: "onSubmit" as FormValidationMode,
		validationDebounceTime: 0,
		markedDirty: false,
		validateOnChange: false,
		validityData: {
			state: DEFAULT_VALIDITY_STATE,
			error: "",
			errors: [],
			value: null,
			initialValue: "init",
		} as FieldValidityData,
		validitySource: source,
		shouldValidateOnChange() {
			return host.validateOnChange;
		},
		runValidate: vi.fn<Validate>(() => null),
		publish: vi.fn((data: FieldValidityData) => {
			host.validityData = data;
			host.valid = data.state.valid;
		}),
	};
	const { scheduler } = createFakePlatform();
	const runner = new FieldValidation({ field: host, scheduler });
	return { source, host, runner, scheduler };
}

/** A promise whose settlement the test controls. */
function deferred<T>() {
	let resolve!: (value: T) => void;
	let reject!: (reason: unknown) => void;
	const promise = new Promise<T>((res, rej) => {
		resolve = res;
		reject = rej;
	});
	return { promise, resolve, reject };
}

const lastPublished = (host: FakeField) => host.publish.mock.lastCall?.[0] as FieldValidityData;

describe("FieldValidation", () => {
	describe("commit", () => {
		it("publishes native errors without calling validate outside onChange validation", async () => {
			const { source, host, runner } = setup();
			source.native({ typeMismatch: true }, "Enter an email");
			await runner.commit("x");
			expect(host.runValidate).not.toHaveBeenCalled();
			expect(host.publish).toHaveBeenCalledOnce();
			const data = lastPublished(host);
			expect(data.state.valid).toBe(false);
			expect(data.state.typeMismatch).toBe(true);
			expect(data.error).toBe("Enter an email");
			expect(data.errors).toEqual(["Enter an email"]);
			expect(data.value).toBe("x");
			// The baseline belongs to the field and is carried through.
			expect(data.initialValue).toBe("init");
		});

		it("runs validate once native constraints pass, and installs its message", async () => {
			const { source, host, runner } = setup();
			host.runValidate.mockReturnValue("Too short");
			await runner.commit("ab");
			expect(host.runValidate).toHaveBeenCalledWith("ab");
			const data = lastPublished(host);
			expect(data.state.valid).toBe(false);
			expect(data.state.customError).toBe(true);
			expect(data.errors).toEqual(["Too short"]);
			expect(source.setCustomError).toHaveBeenCalledWith("Too short");
		});

		it("joins an array of messages, dropping empty entries", async () => {
			const { source, host, runner } = setup();
			host.runValidate.mockReturnValue(["a", "", "b"]);
			await runner.commit("v");
			expect(lastPublished(host).errors).toEqual(["a", "b"]);
			expect(lastPublished(host).error).toBe("a");
			expect(source.setCustomError).toHaveBeenCalledWith("a\nb");
		});

		it("treats an empty result as valid", async () => {
			const { host, runner } = setup();
			host.runValidate.mockReturnValue(["", ""]);
			await runner.commit("v");
			expect(lastPublished(host).state.valid).toBe(true);
			expect(lastPublished(host).errors).toEqual([]);
		});

		it("runs validate during onChange validation even with native errors", async () => {
			const { source, host, runner } = setup();
			host.validateOnChange = true;
			source.native({ typeMismatch: true }, "Enter an email");
			await runner.commit("x");
			expect(host.runValidate).toHaveBeenCalledWith("x");
			// validate passed: the native error is still reported.
			const data = lastPublished(host);
			expect(data.state.valid).toBe(false);
			expect(data.errors).toEqual(["Enter an email"]);
		});

		it("suppresses valueMissing until the field is marked dirty", async () => {
			const { source, host, runner } = setup();
			source.native({ valueMissing: true }, "Fill this in");
			await runner.commit("");
			let data = lastPublished(host);
			expect(data.state.valid).toBe(true);
			expect(data.state.valueMissing).toBe(false);
			expect(data.errors).toEqual([]);
			expect(data.error).toBe("");

			host.markedDirty = true;
			await runner.commit("");
			data = lastPublished(host);
			expect(data.state.valid).toBe(false);
			expect(data.state.valueMissing).toBe(true);
			expect(data.errors).toEqual(["Fill this in"]);
		});

		it("does not suppress valueMissing alongside another native error", async () => {
			const { source, host, runner } = setup();
			source.native({ valueMissing: true, tooShort: true }, "Too short");
			await runner.commit("");
			expect(lastPublished(host).state.valid).toBe(false);
			expect(lastPublished(host).state.valueMissing).toBe(true);
		});

		it("validates the logical value when the field has no input", async () => {
			const { source, host, runner } = setup();
			source.present = false;
			host.runValidate.mockReturnValue("Pick one");
			await runner.commit(["a"]);
			expect(host.runValidate).toHaveBeenCalledWith(["a"]);
			expect(lastPublished(host).state).toMatchObject({ valid: false, customError: true });
			// No input to carry the message.
			expect(source.setCustomError).not.toHaveBeenCalled();
		});

		it("keeps a barred control's custom error in field state only", async () => {
			const { source, host, runner } = setup();
			source.willValidate = false;
			source.native({ valueMissing: true }, "");
			host.runValidate.mockReturnValue("Nope");
			await runner.commit("v");
			expect(lastPublished(host).state).toEqual({
				...DEFAULT_VALIDITY_STATE,
				valid: false,
				customError: true,
			});
			expect(source.setCustomError).not.toHaveBeenCalled();
		});

		it("clears its own custom error before reading native validity", async () => {
			const { source, host, runner } = setup();
			host.runValidate.mockReturnValue("Bad");
			await runner.commit("a");
			expect(source.log).toEqual(["clear", "set:Bad"]);

			host.runValidate.mockReturnValue(null);
			await runner.commit("b");
			// The previous message is withdrawn first, so it isn't read back as a native error.
			expect(source.log).toEqual(["clear", "set:Bad", "clear"]);
			expect(host.runValidate).toHaveBeenCalledTimes(2);
			expect(lastPublished(host).state.valid).toBe(true);
			expect(lastPublished(host).state.customError).toBe(false);
		});

		it("reports a foreign custom error after validate passes", async () => {
			const { source, host, runner } = setup();
			host.validateOnChange = true;
			source.foreign = "Other input";
			await runner.commit("v");
			expect(lastPublished(host).errors).toEqual(["Other input"]);
		});
	});

	describe("revalidation", () => {
		it("does nothing unless the field is invalid", async () => {
			const { source, host, runner } = setup();
			host.valid = true;
			await runner.commit("x", { revalidate: true });
			host.valid = null;
			await runner.commit("x", { revalidate: true });
			expect(host.publish).not.toHaveBeenCalled();
			expect(source.clearCustomError).not.toHaveBeenCalled();
			expect(host.runValidate).not.toHaveBeenCalled();
		});

		it("does nothing without an input", async () => {
			const { source, host, runner } = setup();
			host.valid = false;
			source.present = false;
			await runner.commit("x", { revalidate: true });
			expect(host.publish).not.toHaveBeenCalled();
		});

		it("marks the field valid once valueMissing is resolved, without validating", async () => {
			const { source, host, runner } = setup();
			host.valid = false;
			source.custom = "Old custom error";
			await runner.commit("filled", { revalidate: true });
			expect(source.clearCustomError).toHaveBeenCalledOnce();
			expect(host.runValidate).not.toHaveBeenCalled();
			const data = lastPublished(host);
			expect(data.state).toEqual({ ...DEFAULT_VALIDITY_STATE, valid: true });
			expect(data.errors).toEqual([]);
			expect(data.value).toBe("filled");
		});

		it("defers other native errors to the next full validation once valueMissing resolves", async () => {
			const { source, host, runner } = setup();
			host.valid = false;
			source.native({ typeMismatch: true }, "Enter an email");
			await runner.commit("not-an-email", { revalidate: true });
			expect(lastPublished(host).state.valid).toBe(true);
			expect(lastPublished(host).errors).toEqual([]);
		});

		it("reports a foreign custom error left after clearing its own", async () => {
			const { source, host, runner } = setup();
			host.valid = false;
			source.foreign = "Other input";
			await runner.commit("filled", { revalidate: true });
			const data = lastPublished(host);
			expect(data.state).toEqual({ ...DEFAULT_VALIDITY_STATE, valid: false, customError: true });
			expect(data.errors).toEqual(["Other input"]);
		});

		it("publishes a still-missing value's native state without validating", async () => {
			const { source, host, runner } = setup();
			host.valid = false;
			host.markedDirty = true;
			source.native({ valueMissing: true }, "Fill this in");
			await runner.commit("", { revalidate: true });
			expect(host.runValidate).not.toHaveBeenCalled();
			const data = lastPublished(host);
			expect(data.state.valueMissing).toBe(true);
			expect(data.errors).toEqual(["Fill this in"]);
		});

		it("defers when valueMissing comes with another native error", async () => {
			const { source, host, runner } = setup();
			host.valid = false;
			source.native({ valueMissing: true, patternMismatch: true }, "Fill this in");
			await runner.commit("", { revalidate: true });
			expect(host.publish).not.toHaveBeenCalled();
		});

		it("is what a change does outside onChange validation", async () => {
			const { source, host, runner } = setup();
			host.validationDebounceTime = 500;
			host.valid = false;
			source.native({}, "");
			runner.change("fixed");
			// Immediate despite the debounce: only onChange validation is debounced.
			expect(lastPublished(host).state.valid).toBe(true);
			expect(host.runValidate).not.toHaveBeenCalled();

			host.publish.mockClear();
			host.valid = true;
			runner.change("again");
			expect(host.publish).not.toHaveBeenCalled();
		});
	});

	describe("async validate", () => {
		it("goes neutral while the validator runs, then publishes its result", async () => {
			const { host, runner } = setup();
			const pending = deferred<FieldValidateResult>();
			host.runValidate.mockReturnValue(pending.promise);
			const done = runner.commit("v");
			expect(host.publish).toHaveBeenCalledOnce();
			expect(lastPublished(host).state.valid).toBeNull();

			pending.resolve("Taken");
			await done;
			expect(host.publish).toHaveBeenCalledTimes(2);
			expect(lastPublished(host).state).toMatchObject({ valid: false, customError: true });
			expect(lastPublished(host).errors).toEqual(["Taken"]);
		});

		it("keeps a native failure while the validator runs", async () => {
			const { source, host, runner } = setup();
			host.validateOnChange = true;
			source.native({ typeMismatch: true }, "Enter an email");
			const pending = deferred<FieldValidateResult>();
			host.runValidate.mockReturnValue(pending.promise);
			const done = runner.commit("x");
			expect(lastPublished(host).state.valid).toBe(false);
			expect(lastPublished(host).errors).toEqual(["Enter an email"]);
			pending.resolve(null);
			await done;
			expect(lastPublished(host).state.valid).toBe(false);
		});

		it("keeps a previous custom error while the validator runs outside onSubmit mode", async () => {
			const { host, runner } = setup();
			host.validationMode = "onBlur";
			host.runValidate.mockReturnValue("Taken");
			await runner.commit("a");
			const previous = host.validityData;
			host.publish.mockClear();

			const pending = deferred<FieldValidateResult>();
			host.runValidate.mockReturnValue(pending.promise);
			const done = runner.commit("b");
			expect(host.publish).not.toHaveBeenCalled();
			expect(host.validityData).toBe(previous);
			pending.resolve(null);
			await done;
			expect(lastPublished(host).state.valid).toBe(true);
		});

		it("goes neutral over a previous custom error in onSubmit mode", async () => {
			const { host, runner } = setup();
			host.runValidate.mockReturnValue("Taken");
			await runner.commit("a");
			host.publish.mockClear();

			const pending = deferred<FieldValidateResult>();
			host.runValidate.mockReturnValue(pending.promise);
			const done = runner.commit("b");
			expect(lastPublished(host).state.valid).toBeNull();
			pending.resolve(null);
			await done;
		});

		it("drops a stale result when a newer commit starts", async () => {
			const { host, runner } = setup();
			const first = deferred<FieldValidateResult>();
			host.runValidate.mockReturnValueOnce(first.promise).mockReturnValueOnce(null);
			const stale = runner.commit("a");
			await runner.commit("b");
			expect(lastPublished(host).value).toBe("b");
			expect(lastPublished(host).state.valid).toBe(true);
			const published = host.publish.mock.calls.length;

			first.resolve("Stale error");
			await stale;
			expect(host.publish).toHaveBeenCalledTimes(published);
			expect(host.validityData.state.valid).toBe(true);
		});

		it("drops a stale result when a newer change starts", async () => {
			const { host, runner } = setup();
			host.validateOnChange = true;
			const first = deferred<FieldValidateResult>();
			const second = deferred<FieldValidateResult>();
			host.runValidate.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
			runner.change("a");
			runner.change("b");

			// The store awaits each validator before the test does, so its result lands first.
			second.resolve(null);
			await second.promise;
			first.resolve("Stale error");
			await first.promise;
			expect(lastPublished(host).value).toBe("b");
			expect(lastPublished(host).state.valid).toBe(true);
		});

		it("keeps the previous state and rejects when the validator rejects", async () => {
			const { host, runner } = setup();
			host.validationMode = "onBlur";
			host.runValidate.mockReturnValue("Taken");
			await runner.commit("a");
			const previous = host.validityData;
			host.publish.mockClear();

			const failure = new Error("network");
			host.runValidate.mockReturnValue(Promise.reject(failure));
			await expect(runner.commit("b")).rejects.toBe(failure);
			expect(host.publish).not.toHaveBeenCalled();
			expect(host.validityData).toBe(previous);
		});

		it("re-reads native validity after the validator settles", async () => {
			const { source, host, runner } = setup();
			host.validateOnChange = true;
			const pending = deferred<FieldValidateResult>();
			host.runValidate.mockReturnValue(pending.promise);
			const done = runner.commit("x");
			source.native({ typeMismatch: true }, "Enter an email");
			pending.resolve(null);
			await done;
			expect(lastPublished(host).state.typeMismatch).toBe(true);
			expect(lastPublished(host).errors).toEqual(["Enter an email"]);
		});
	});

	describe("change and debounce", () => {
		it("validates on change right away without a debounce", () => {
			const { host, runner } = setup();
			host.validateOnChange = true;
			runner.change("a");
			expect(host.runValidate).toHaveBeenCalledWith("a");
			expect(lastPublished(host).value).toBe("a");
		});

		it("debounces change validation and validates the latest value once", () => {
			const { host, runner, scheduler } = setup();
			host.validateOnChange = true;
			host.validationDebounceTime = 100;
			runner.change("a");
			scheduler.advance(60);
			runner.change("ab");
			scheduler.advance(99);
			expect(host.runValidate).not.toHaveBeenCalled();
			scheduler.advance(1);
			expect(host.runValidate).toHaveBeenCalledOnce();
			expect(host.runValidate).toHaveBeenCalledWith("ab");
			// Nothing else is pending.
			scheduler.advance(100);
			expect(host.runValidate).toHaveBeenCalledOnce();
		});

		it("validates an empty value immediately, even with a debounce", () => {
			const { host, runner, scheduler } = setup();
			host.validateOnChange = true;
			host.validationDebounceTime = 100;
			runner.change("a");
			runner.change("");
			expect(host.runValidate).toHaveBeenCalledOnce();
			expect(host.runValidate).toHaveBeenCalledWith("");
			// The pending "a" was replaced.
			scheduler.advance(100);
			expect(host.runValidate).toHaveBeenCalledOnce();
		});

		it("cancels a pending debounced change on a commit", () => {
			const { host, runner, scheduler } = setup();
			host.validateOnChange = true;
			host.validationDebounceTime = 100;
			runner.change("a");
			void runner.commit("b");
			scheduler.advance(100);
			expect(host.runValidate.mock.calls).toEqual([["b"]]);
		});

		it("drops the pending timer without validating on cancelPending", () => {
			const { host, runner, scheduler } = setup();
			host.validateOnChange = true;
			host.validationDebounceTime = 100;
			runner.change("a");
			runner.change(undefined, { cancelPending: true });
			scheduler.advance(100);
			expect(host.runValidate).not.toHaveBeenCalled();
			expect(host.publish).not.toHaveBeenCalled();
		});

		it("drops an in-flight result on cancelPending", async () => {
			const { host, runner } = setup();
			const pending = deferred<FieldValidateResult>();
			host.runValidate.mockReturnValue(pending.promise);
			const done = runner.commit("a");
			const published = host.publish.mock.calls.length;
			runner.change(undefined, { cancelPending: true });
			pending.resolve("Late");
			await done;
			expect(host.publish).toHaveBeenCalledTimes(published);
		});

		it("drops the pending timer and the in-flight result on dispose", async () => {
			const { host, runner, scheduler } = setup();
			const pending = deferred<FieldValidateResult>();
			host.runValidate.mockReturnValue(pending.promise);
			const done = runner.commit("a");
			const published = host.publish.mock.calls.length;
			runner.dispose();
			pending.resolve("Late");
			await done;
			expect(host.publish).toHaveBeenCalledTimes(published);

			host.validateOnChange = true;
			host.validationDebounceTime = 100;
			host.runValidate.mockClear();
			runner.change("b");
			runner.dispose();
			scheduler.advance(100);
			expect(host.runValidate).not.toHaveBeenCalled();
		});
	});
});
