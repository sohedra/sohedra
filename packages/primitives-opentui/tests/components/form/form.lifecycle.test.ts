import type { InputRenderable } from "@opentui/core";
import { flushSync, type ComponentProps } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { drawn } from "../../kit/kit-app.js";
import FormProject, { type Project } from "./fixtures/form-project.svelte";

const EMPTY: Project = {
	name: "",
	plan: null,
	labels: [],
	people: [],
	country: "",
	seats: null,
	budget: 0,
	access: null,
	alerts: [],
	code: "",
	secret: "",
	due: "",
	digest: false,
	terms: false,
};
/** What the steps of `fill` give. */
const FILLED: Project = {
	name: "Apollo",
	plan: "Team",
	labels: ["Docs"],
	people: ["Grace"],
	country: "Peru",
	seats: 3,
	budget: 50,
	access: "Public",
	alerts: ["Push"],
	code: "1234",
	secret: "hunter2",
	due: "2027-03-06",
	digest: true,
	terms: true,
};
const OTHER: Project = {
	name: "Gemini",
	plan: "Free",
	labels: ["Bug", "Docs"],
	people: ["Ada", "Linus"],
	country: "Norway",
	seats: 12,
	budget: 40,
	access: "Private",
	alerts: ["Email", "Push"],
	code: "9876",
	secret: "correct horse",
	due: "2027-03-05",
	digest: false,
	terms: true,
};
type FieldName = Extract<keyof Project, string>;
const NAMES = Object.keys(EMPTY) as FieldName[];
/** The fields an empty form refuses, in the order they are on the page. */
const REFUSED = NAMES.filter((name) => name !== "digest");
/** The element each field gives the focus to, when it isn't named after the field. */
const TARGETS: Partial<Record<FieldName, string>> = {
	access: "Private",
	alerts: "Email",
	code: "code-0",
};
/** The elements where Enter submits: the text fields and the checkboxes. */
const ENTER_SUBMITS = ["name", "people", "country", "seats", "code-0", "secret", "Email", "terms"];

async function draw(record: Project, props: Partial<ComponentProps<typeof FormProject>> = {}) {
	const onSave = vi.fn();
	const all = { record, onSave, ...props } as ComponentProps<typeof FormProject>;
	// Boundary: the renderer takes any props, and these are the component's own.
	const setup = await drawn(FormProject as never, all as never, 60, 90);
	const { renderer, mockInput: keys, mockMouse: mouse } = setup;
	/** What an event changed is drawn, and a closed popup gone. */
	const settle = async () => {
		for (let i = 0; i < 3; i++) {
			flushSync();
			await setup.renderOnce();
		}
	};
	await settle();
	const find = (id: string) => renderer.root.findDescendantById(id);
	const click = async (id: string, right = 0) => {
		const { x, y } = find(id)!;
		await mouse.click(x + right, y);
		await settle();
	};
	const type = async (id: string, text: string) => {
		find(id)!.focus();
		await keys.typeText(text);
		await settle();
	};
	const textOf = (id: string) => {
		const text = (find(id) as { plainText?: string } | undefined)?.plainText;
		return text ?? "";
	};
	const stateOf = (name: FieldName) => textOf(`${name}-state`);
	/** Gives each field its value in `FILLED`, as a user does. */
	const fill: Record<FieldName, () => Promise<unknown>> = {
		name: () => type("name", "Apollo"),
		plan: async () => {
			await click("plan");
			await click("plan-team");
		},
		labels: async () => {
			await click("labels");
			await click("labels-docs");
			keys.pressEscape();
			await new Promise((resolve) => setTimeout(resolve, 60));
			await settle();
		},
		people: async () => {
			await type("people", "Gr");
			await click("Grace");
		},
		country: async () => {
			await type("country", "Pe");
			await click("Peru");
		},
		seats: () => type("seats", "3"),
		budget: () => click("budget-control", 5),
		access: () => click("Public"),
		alerts: () => click("Push"),
		code: () => type("code-0", "1234"),
		secret: () => type("secret", "hunter2"),
		due: () => click("2027-03-06"),
		digest: () => click("digest"),
		terms: () => click("terms"),
	};
	return {
		onSave,
		fill,
		enterIn: async (id: string) => {
			find(id)!.focus();
			keys.pressEnter();
			await settle();
		},
		click,
		type,
		stateOf,
		fieldsThat: (state: string) => NAMES.filter((name) => stateOf(name).includes(state)),
		errorOf: (name: FieldName) => (find(`${name}-error`) ? "shown" : "none"),
		focused: () => renderer.currentFocusedRenderable?.id,
		valueOf: (id: string) => (find(id) as InputRenderable).value,
		find,
	};
}

describe("Form with every control", () => {
	it("starts without a field dirty, touched or invalid", async () => {
		const { stateOf } = await draw(EMPTY);
		expect(NAMES.map(stateOf).join("").trim()).toBe("");
	});

	it("gives onFormSubmit what the user filled in", async () => {
		const { onSave, fill, fieldsThat, click } = await draw(EMPTY);
		for (const name of NAMES) {
			await fill[name]();
		}
		expect(fieldsThat("dirty")).toEqual(NAMES);
		await click("submit");
		expect(onSave).toHaveBeenCalledExactlyOnceWith(FILLED);
	});

	it("leads the user through each refused field, from the first to the last", async () => {
		const { onSave, focused, fill, fieldsThat, stateOf, errorOf, click } = await draw(EMPTY);
		await click("submit");
		expect(fieldsThat("invalid")).toEqual(REFUSED);
		for (const name of REFUSED) {
			await expect.poll(focused, { message: name }).toBe(TARGETS[name] ?? name);
			expect(errorOf(name)).toBe("shown");
			await fill[name]();
			await expect.poll(() => stateOf(name), { message: name }).not.toContain("invalid");
			expect(onSave).not.toHaveBeenCalled();
			await click("submit");
		}
		expect(onSave).toHaveBeenCalledTimes(1);
	});

	it("submits a record it was given as it is", async () => {
		const { onSave, fieldsThat, click } = await draw(OTHER);
		expect(fieldsThat("dirty")).toEqual([]);
		await click("submit");
		expect(onSave).toHaveBeenCalledExactlyOnceWith(OTHER);
	});

	it("is submitted by Enter in each control that takes it, unless the submit button is off", async () => {
		const idle = await draw(OTHER);
		const saving = await draw(OTHER, { isSaving: true });
		for (const id of ENTER_SUBMITS) {
			await idle.enterIn(id);
			await saving.enterIn(id);
			expect({ id, calls: idle.onSave.mock.calls }).toEqual({ id, calls: [[OTHER]] });
			idle.onSave.mockClear();
		}
		expect(saving.onSave).not.toHaveBeenCalled();
	});

	it("shows the server's error at each control, and takes a fix made in another field", async () => {
		let refused: FieldName = "name";
		const { onSave, focused, errorOf, type, click } = await draw(OTHER, {
			answer: () => ({ [refused]: "No" }),
		});
		for (const [index, name] of NAMES.entries()) {
			refused = name;
			await type(name === "name" ? "secret" : "name", "x");
			await click("submit");
			expect(onSave).toHaveBeenCalledTimes(index + 1);
			await expect.poll(() => errorOf(name), { message: name }).toBe("shown");
			await expect.poll(focused, { message: name }).toBe(TARGETS[name] ?? name);
		}
	});

	it("puts every control back, without a message", async () => {
		const { onSave, fill, fieldsThat, click } = await draw(EMPTY);
		await click("submit");
		// The rest stay refused.
		for (const name of NAMES.filter((_, index) => index % 2 === 0)) {
			await fill[name]();
		}
		await click("reset");
		await expect.poll(() => fieldsThat("dirty")).toEqual([]);
		expect(fieldsThat("invalid")).toEqual([]);
		await click("submit");
		expect(fieldsThat("invalid")).toEqual(REFUSED);
		expect(onSave).not.toHaveBeenCalled();
	});

	it("shows and submits another record the app loads", async () => {
		const { onSave, valueOf, find, click } = await draw(FILLED, { next: OTHER });
		await click("load");
		expect(valueOf("name")).toBe("Gemini");
		expect(find("Linus-chip")).toBeDefined();
		expect(valueOf("country")).toBe("Norway");
		expect(valueOf("seats")).toBe("12");
		await click("submit");
		expect(onSave).toHaveBeenCalledExactlyOnceWith(OTHER);
	});
});
