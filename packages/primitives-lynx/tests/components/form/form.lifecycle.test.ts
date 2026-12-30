import {
	fireEvent,
	hostApp,
	render,
	screen,
	userEvent,
	type ScreenElement,
} from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";
import { describe, expect, it, vi } from "vitest";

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
const TARGETS: Partial<Record<FieldName, string>> = { access: "Private", alerts: "Email" };

const byId = (id: string) => screen.getByTestId(id);
const tap = (id: string) => userEvent.tap(byId(id));
const type = (id: string, text: string) => userEvent.type(byId(id), text);
/** The one input behind the code's slots. */
const codeInput = () => byId("code").children.at(-1)!;
const stateOf = (name: FieldName) => byId(`${name}-state`).text;
const fieldsThat = (state: string) => NAMES.filter((name) => stateOf(name).includes(state));

/** Gives each field its value in `FILLED`, as a user does. */
const fill: Record<FieldName, () => Promise<unknown>> = {
	name: () => type("name", "Apollo"),
	plan: async () => {
		await tap("plan");
		await tap("plan-team");
	},
	labels: async () => {
		await tap("labels");
		await tap("labels-docs");
		await tap("labels");
	},
	people: async () => {
		await type("people", "Gr");
		await tap("Grace");
	},
	country: async () => {
		await type("country", "Pe");
		await tap("Peru");
	},
	seats: () => type("seats", "3"),
	budget: async () => {
		await fireEvent.layout(byId("budget-control"), { left: 0, top: 0, width: 200, height: 20 });
		await fireEvent.layout(byId("budget"), { left: 100, top: 10, width: 0, height: 0 });
		await fireEvent(byId("budget-control"), "touchstart");
		await fireEvent(byId("budget-control"), "touchend");
	},
	access: () => tap("Public"),
	alerts: () => tap("Push"),
	code: () => userEvent.type(codeInput(), "1234"),
	secret: () => type("secret", "hunter2"),
	due: () => tap("2027-03-06"),
	digest: () => tap("digest"),
	terms: () => tap("terms"),
};

async function draw(record: Project, props: Partial<ComponentProps<typeof FormProject>> = {}) {
	const onSave = vi.fn();
	const focused: string[] = [];
	const { rerender } = await render(FormProject, {
		props: { record, onSave, isSaving: false, ...props },
	});
	const focus = (_params: unknown, element: ScreenElement) =>
		void focused.push(element === codeInput() ? "code" : String(element.attribute("data-testid")));
	hostApp.answer("focus", focus);
	hostApp.answer("requestAccessibilityFocus", focus);
	return { onSave, focused, rerender };
}

describe("Form with every control", () => {
	it("starts without a field dirty, touched or invalid", async () => {
		await draw(EMPTY);
		expect(NAMES.map(stateOf).join("")).toBe("");
	});

	it("gives onFormSubmit what the user filled in", async () => {
		const { onSave } = await draw(EMPTY);
		for (const name of NAMES) {
			await fill[name]();
		}
		expect(fieldsThat("dirty")).toEqual(NAMES);
		await tap("submit");
		expect(onSave).toHaveBeenCalledExactlyOnceWith(FILLED);
	});

	it("leads the user through each refused field, from the first to the last", async () => {
		const { onSave, focused } = await draw(EMPTY);
		await tap("submit");
		expect(fieldsThat("invalid")).toEqual(REFUSED);
		for (const name of REFUSED) {
			await expect.poll(() => focused.at(-1), { message: name }).toBe(TARGETS[name] ?? name);
			expect(byId(`${name}-error`).text).not.toBe("");
			await fill[name]();
			await expect.poll(() => stateOf(name), { message: name }).not.toContain("invalid");
			expect(onSave).not.toHaveBeenCalled();
			await tap("submit");
		}
		expect(onSave).toHaveBeenCalledTimes(1);
	});

	it("submits a record it was given as it is", async () => {
		const { onSave } = await draw(OTHER);
		expect(fieldsThat("dirty")).toEqual([]);
		await tap("submit");
		expect(onSave).toHaveBeenCalledExactlyOnceWith(OTHER);
	});

	it("submits with the confirm key of each text field, but not while the submit button is off", async () => {
		const { rerender, onSave } = await draw(OTHER);
		const texts = ["name", "people", "country", "seats", "code", "secret"];
		const confirmAll = async () => {
			for (const id of texts) {
				const field = id === "code" ? codeInput() : byId(id);
				await fireEvent(field, "confirm", { value: field.text });
			}
		};
		await confirmAll();
		expect(onSave).toHaveBeenCalledTimes(texts.length);
		await rerender({ isSaving: true });
		await confirmAll();
		expect(onSave).toHaveBeenCalledTimes(texts.length);
	});

	it("shows the server's error at each control, and takes a fix made in another field", async () => {
		let refused: FieldName = "name";
		const { onSave, focused } = await draw(OTHER, { answer: () => ({ [refused]: "No" }) });
		for (const [index, name] of NAMES.entries()) {
			refused = name;
			await type(name === "name" ? "secret" : "name", "x");
			await tap("submit");
			expect(onSave).toHaveBeenCalledTimes(index + 1);
			await expect
				.poll(() => screen.queryByTestId(`${name}-error`)?.text, { message: name })
				.toBe("No");
			await expect.poll(() => focused.at(-1), { message: name }).toBe(TARGETS[name] ?? name);
		}
	});

	it("puts every control back, without a message", async () => {
		const { onSave } = await draw(EMPTY);
		await tap("submit");
		// The rest stay refused.
		for (const name of NAMES.filter((_, index) => index % 2 === 0)) {
			await fill[name]();
		}
		await tap("reset");
		await expect.poll(() => fieldsThat("dirty")).toEqual([]);
		expect(fieldsThat("invalid")).toEqual([]);
		await tap("submit");
		expect(fieldsThat("invalid")).toEqual(REFUSED);
		expect(onSave).not.toHaveBeenCalled();
	});

	it("shows and submits another record the app loads", async () => {
		const { onSave } = await draw(FILLED, { next: OTHER });
		await tap("load");
		await expect.poll(() => byId("name").text).toBe("Gemini");
		expect(byId("plan").text).toBe("Free");
		expect(byId("labels").text).toBe("Bug, Docs");
		expect(byId("Linus-chip").text).toBe("Linus");
		expect(byId("country").text).toBe("Norway");
		expect(byId("seats").text).toBe("12");
		await tap("submit");
		expect(onSave).toHaveBeenCalledExactlyOnceWith(OTHER);
	});
});
