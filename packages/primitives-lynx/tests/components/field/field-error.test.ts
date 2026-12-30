import { fireEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import {
	byId,
	classesOf,
	drawPhone,
	errorText,
	type FieldPageProps,
	tap,
	write,
} from "../../kit/kit-field.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

const taken: FieldPageProps["field"] = {
	validationMode: "onChange",
	validate: (value) => (value === "ada" ? "Taken" : null),
};

describe("Field.Error without `match`", () => {
	const any = { match: undefined };

	it("shows the validator's messages, and nothing for a missing value, which has no words", async () => {
		await drawPhone({
			error: any,
			field: { validationMode: "onChange", validate: () => null },
			input: { required: true, defaultValue: "a" },
		});
		await write("");
		expect([errorText("missing"), errorText()]).toEqual(["Enter an address", ""]);
	});

	it("shows the form's error for its field alone", async () => {
		const { rerender } = await drawPhone({ error: any, form: { errors: { name: "Taken" } } });
		expect(errorText()).toBeNull();
		await rerender({ form: { errors: { email: ["Taken", "Too long"] } } });
		expect([errorText(), errorText("missing")]).toEqual(["Taken\nToo long", null]);
	});

	it("goes by the text field's own name in a field without one", async () => {
		await drawPhone({
			error: any,
			field: { name: undefined },
			input: { name: "mail" },
			form: { errors: { mail: "Taken" } },
		});
		expect(errorText()).toBe("Taken");
	});

	it.each([[], "", undefined])("shows nothing for the form's error %j", async (none) => {
		await drawPhone({ error: any, form: { errors: { email: none as string } } });
		expect(errorText()).toBeNull();
	});
});

describe("Field.Error's `match`", () => {
	it("leaves the form's errors to those without one", async () => {
		await drawPhone({ form: { errors: { email: "Taken" } }, error: { match: "customError" } });
		expect(errorText()).toBeNull();
	});

	it("shows always with `true`, with the app's words", async () => {
		const { rerender } = await drawPhone({ error: { match: true } });
		expect(errorText()).toBe("");
		await rerender({ field: { disabled: true } });
		expect(errorText()).toBe("");
	});
});

describe("Field.Error's `errors`", () => {
	it("shows what the app gives, in place of all others, with or without a message in it", async () => {
		const { rerender } = await drawPhone({
			field: taken,
			error: { errors: ["No"], match: "valueMissing" },
		});
		await write("ada");
		expect(errorText()).toBe("No");
		await rerender({ error: { errors: [{ message: "One" }, "", undefined, "Two"] } });
		expect(errorText()).toBe("One\nTwo");
		await rerender({ error: { errors: [undefined, ""] } });
		await later();
		expect(errorText()).toBeNull();
	});

	it("hides while the field is off", async () => {
		await drawPhone({ field: { disabled: true }, error: { errors: ["No"] } });
		expect(errorText()).toBeNull();
	});
});

describe("Field.Error coming and going", () => {
	it("comes in from its starting style", async () => {
		const seen: unknown[] = [];
		const follow = ({ transitionStatus }: { transitionStatus?: string | undefined }) => {
			seen.push(transitionStatus);
			return "error";
		};
		await drawPhone({ field: taken, error: { class: follow } });
		await write("ada");
		expect([seen[0], seen.at(-1)]).toEqual(["starting", undefined]);
	});

	it("keeps its last words until it has animated out", async () => {
		await drawPhone({ field: taken });
		await write("ada");
		await later();
		startTransitions();
		await write("adam");
		await later();
		expect(errorText()).toBe("Taken");
		expect(classesOf("error")).toContain("ui-ending-style");
		await fireEvent(byId("error"), "transitionend");
		await later();
		expect(errorText()).toBeNull();
	});

	it("stays when the message returns on its way out", async () => {
		await drawPhone({ field: taken });
		await write("ada");
		await later();
		startTransitions();
		await write("adam");
		await write("ada");
		await fireEvent(byId("error"), "transitionend");
		await later();
		expect(errorText()).toBe("Taken");
		expect(classesOf("error")).not.toContain("ui-ending-style");
	});

	it("goes with a reset", async () => {
		await drawPhone({ form: {}, field: taken });
		await write("ada");
		await tap("reset");
		await later();
		expect(errorText()).toBeNull();
	});
});
