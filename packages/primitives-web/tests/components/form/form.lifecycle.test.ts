// One form with every control that holds a value, styled and wrapped as an app does, with a date
// picker that isn't ours: filled in, refused field by field, answered by a server, edited, reset and
// given another record.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { type Locator, page, userEvent } from "vitest/browser";

import FormProject, { type Project } from "./fixtures/form-project.svelte";

const EMPTY: Project = {
	name: "",
	plan: null,
	labels: [],
	people: [],
	country: "",
	seats: null,
	budget: 0,
	hours: [0, 24],
	access: null,
	alerts: [],
	code: "",
	secret: "",
	due: "",
	digest: false,
	terms: false,
};
const FILLED: Project = {
	name: "Apollo",
	plan: "team",
	labels: ["docs"],
	people: ["Grace"],
	country: "Peru",
	seats: 3,
	budget: 1,
	hours: [1, 24],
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
	plan: "free",
	labels: ["bug", "docs"],
	people: ["Ada", "Linus"],
	country: "Norway",
	seats: 12,
	budget: 40,
	hours: [9, 17],
	access: "Private",
	alerts: ["Email", "Push"],
	code: "9876",
	secret: "correct horse",
	due: "2027-03-07",
	digest: false,
	terms: true,
};
type FieldName = Extract<keyof Project, string>;
const NAMES = Object.keys(EMPTY) as FieldName[];
/** The fields an empty form refuses, in the order they are on the page. */
const REFUSED = NAMES.filter((name) => name !== "hours" && name !== "digest");

async function setup(record: Project, answer?: () => Record<string, string>) {
	const onSave = vi.fn();
	const screen = await render(FormProject, { record, onSave, ...(answer && { answer }) });
	const pick = async (trigger: Locator, option: string) => {
		await userEvent.click(trigger);
		await userEvent.click(page.getByRole("option", { name: option }));
	};
	/** What a user acts on in each field: where Form must put the focus. */
	const control: Record<FieldName, Locator> = {
		name: screen.getByRole("textbox", { name: "Name" }),
		plan: screen.getByRole("combobox", { name: "Plan" }),
		labels: screen.getByRole("combobox", { name: "Labels" }),
		people: screen.getByRole("combobox", { name: "People" }),
		country: screen.getByRole("combobox", { name: "Country" }),
		seats: screen.getByRole("textbox", { name: "Seats" }),
		budget: screen.getByRole("slider", { name: "Budget" }),
		// A range takes it on its last thumb.
		hours: screen.getByRole("slider", { name: "Hours" }).last(),
		access: screen.getByRole("radio", { name: "Private" }),
		alerts: screen.getByRole("checkbox", { name: "Email" }),
		code: screen.getByRole("textbox", { name: "Code" }).first(),
		secret: screen.getByLabelText("Secret", { exact: true }),
		due: screen.getByRole("button", { name: "Due" }),
		digest: screen.getByRole("switch", { name: "Digest" }),
		terms: screen.getByRole("checkbox", { name: "Terms" }),
	};
	/** Gives each field its value in `FILLED`, as a user does. */
	const fill: Record<FieldName, () => Promise<void>> = {
		name: () => userEvent.fill(control.name, "Apollo"),
		plan: () => pick(control.plan, "Team"),
		labels: async () => {
			await pick(control.labels, "Docs");
			await userEvent.keyboard("{Escape}");
		},
		people: async () => {
			await userEvent.fill(control.people, "Gr");
			await userEvent.click(page.getByRole("option", { name: "Grace" }));
		},
		country: async () => {
			await userEvent.fill(control.country, "Pe");
			await userEvent.click(page.getByRole("option", { name: "Peru" }));
		},
		seats: () => userEvent.fill(control.seats, "3"),
		budget: async () => {
			(control.budget.element() as HTMLElement).focus();
			await userEvent.keyboard("{ArrowRight}");
		},
		hours: async () => {
			const start = screen.getByRole("slider", { name: "Hours" }).first();
			(start.element() as HTMLElement).focus();
			await userEvent.keyboard("{ArrowRight}");
		},
		access: () => userEvent.click(screen.getByRole("radio", { name: "Public" })),
		alerts: () => userEvent.click(screen.getByRole("checkbox", { name: "Push" })),
		code: async () => {
			await userEvent.click(control.code);
			await userEvent.keyboard("1234");
		},
		secret: () => userEvent.fill(control.secret, "hunter2"),
		due: async () => {
			await userEvent.click(control.due);
			await userEvent.click(screen.getByRole("button", { name: "2027-03-06" }));
		},
		digest: () => userEvent.click(control.digest),
		terms: () => userEvent.click(control.terms),
	};
	const save = screen.getByRole("button", { name: "Save" });
	return {
		screen,
		onSave,
		control,
		fill,
		submit: () => userEvent.click(save),
		reset: () => userEvent.click(screen.getByRole("button", { name: "Start over" })),
		field: (name: FieldName) => screen.getByTestId(`${name}-field`),
		error: (name: FieldName) => screen.getByTestId(`${name}-error`),
	};
}

/** The fields among all that have `attribute`. */
const fieldsWith = (attribute: string) =>
	NAMES.filter((name) => page.getByTestId(`${name}-field`).element().hasAttribute(attribute));

/** The ids that describe a control, or the group it is in, as a radio's and a checkbox's message does. */
const describedBy = (control: Element) =>
	control.closest("[aria-describedby]")?.getAttribute("aria-describedby")?.split(" ");

describe("Form with every control", () => {
	it("starts without a field dirty, touched or invalid", async () => {
		await setup(EMPTY);
		expect(fieldsWith("data-dirty")).toEqual([]);
		expect(fieldsWith("data-touched")).toEqual([]);
		expect(fieldsWith("data-invalid")).toEqual([]);
	});

	it("gives onFormSubmit what the user filled in", async () => {
		const { fill, submit, onSave } = await setup(EMPTY);
		for (const name of NAMES) {
			await fill[name]();
		}
		expect(fieldsWith("data-dirty")).toEqual(NAMES);
		await submit();
		expect(onSave).toHaveBeenCalledExactlyOnceWith(FILLED);
	});

	it("leads the user through each refused field, from the first to the last", async () => {
		const { fill, submit, control, error, onSave } = await setup(EMPTY);
		await submit();
		expect(fieldsWith("data-invalid")).toEqual(REFUSED);
		for (const name of REFUSED) {
			await expect.element(control[name], { message: name }).toHaveFocus();
			await expect.element(error(name), { message: name }).toBeVisible();
			expect(describedBy(control[name].element())).toContain(error(name).element().id);
			await fill[name]();
			await expect.poll(() => error(name).query(), { message: name }).toBeNull();
			expect(onSave).not.toHaveBeenCalled();
			await submit();
		}
		expect(onSave).toHaveBeenCalledTimes(1);
	});

	it("submits a record it was given as it is", async () => {
		const { submit, onSave } = await setup(OTHER);
		expect(fieldsWith("data-dirty")).toEqual([]);
		await submit();
		expect(onSave).toHaveBeenCalledExactlyOnceWith(OTHER);
	});

	it("shows the server's error at each control, and takes a fix made in another field", async () => {
		let refused: FieldName = "name";
		const { submit, control, error, onSave } = await setup(OTHER, () => ({ [refused]: "No" }));
		for (const [index, name] of NAMES.entries()) {
			refused = name;
			const other = name === "name" ? control.secret : control.name;
			await userEvent.fill(other, `Changed ${index}`);
			await submit();
			expect(onSave).toHaveBeenCalledTimes(index + 1);
			await expect.element(error(name), { message: name }).toHaveTextContent("No");
			await expect.element(control[name], { message: name }).toHaveFocus();
		}
	});

	it("puts every control back, without a message", async () => {
		const { fill, submit, reset, onSave } = await setup(EMPTY);
		await submit();
		// The rest stay refused.
		for (const name of NAMES.filter((_, index) => index % 2 === 0)) {
			await fill[name]();
		}
		await reset();
		await expect.poll(() => fieldsWith("data-dirty")).toEqual([]);
		expect(fieldsWith("data-invalid")).toEqual([]);
		await submit();
		expect(fieldsWith("data-invalid")).toEqual(REFUSED);
		expect(onSave).not.toHaveBeenCalled();
	});

	it("shows and submits another record the app loads", async () => {
		const { screen, submit, control, onSave } = await setup(FILLED);
		(screen.component as unknown as { load(next: Project): void }).load(OTHER);
		await expect.element(control.name).toHaveValue("Gemini");
		await expect.element(control.plan.getByText("Free")).toBeVisible();
		await expect.element(control.labels.getByText("Bug, Docs")).toBeVisible();
		await expect.element(screen.getByRole("button", { name: "Remove Linus" })).toBeVisible();
		await expect.element(control.country).toHaveValue("Norway");
		await expect.element(control.seats).toHaveValue("12");
		await expect.element(control.code).toHaveValue("9");
		await expect.element(control.digest).not.toBeChecked();
		await submit();
		expect(onSave).toHaveBeenCalledExactlyOnceWith(OTHER);
	});
});
