// Form's focus on a phone: the refused field keeps it from a popup that closed just before.
import {
	fireEvent,
	hostApp,
	render,
	screen,
	userEvent,
	type ScreenElement,
} from "@sohedra/svelte-lynx/testing";
import { expect, it, vi } from "vitest";

import FormProject from "./fixtures/form-project.svelte";

it("leaves the screen reader on the refused field when a list closed just before the submit", async () => {
	const record = {
		name: "Apollo",
		plan: null,
		labels: ["Bug"],
		people: ["Ada"],
		country: "Peru",
		seats: 1,
		budget: 1,
		access: null,
		alerts: ["Push"],
		code: "1234",
		secret: "hunter2",
		due: "2027-03-05",
		digest: false,
		terms: true,
	};
	await render(FormProject, { props: { record, onSave: vi.fn() } });
	const focused: unknown[] = [];
	hostApp.answer("focus", () => {
		throw new Error("a phone focuses no view");
	});
	hostApp.answer("requestAccessibilityFocus", (_params, element: ScreenElement) => {
		focused.push(element.attribute("data-testid"));
	});
	await userEvent.tap(screen.getByTestId("plan"));
	await userEvent.tap(screen.getByTestId("plan-team"));
	await userEvent.tap(screen.getByTestId("submit"));
	// Longer than a closed popup waits to give focus back; an event hands over what a timer asked.
	await new Promise((resolve) => setTimeout(resolve, 150));
	await fireEvent(screen.getByTestId("submit"), "layoutchange");
	expect(focused.at(-1)).toBe("Private");
});
