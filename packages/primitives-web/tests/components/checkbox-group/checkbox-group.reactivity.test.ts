// CheckboxGroup through copy-paste wrappers (`let { ...rest } = $props()`), as an app writes them:
// an unbound group keeps the user's selection when a pass-through prop changes, even when the
// wrapper builds its spread object again, and a bound one follows its binding.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import CheckboxGroupWrapped from "./fixtures/checkbox-group-wrapped.svelte";

async function expectSelection(a: boolean, b: boolean) {
	await expect.element(page.getByTestId("a")).toHaveAttribute("aria-checked", String(a));
	await expect.element(page.getByTestId("b")).toHaveAttribute("aria-checked", String(b));
}

describe("CheckboxGroup", () => {
	describe("through a wrapper", () => {
		describe.each(["rest", "fresh-spread"] as const)("unbound (%s)", (mode) => {
			it.each([
				{ change: "disabled", props: { disabled: true }, back: { disabled: false } },
				{ change: "class", props: { className: "two" }, back: { className: "one" } },
				{ change: "data-*", props: { dataState: "two" }, back: { dataState: "one" } },
			])("keeps the user's selection when $change changes", async ({ props, back }) => {
				const screen = await render(CheckboxGroupWrapped, { mode, defaultValue: ["a"] });
				await expectSelection(true, false);

				await userEvent.click(screen.getByTestId("b"));
				await expectSelection(true, true);

				await screen.rerender(props);
				await expectSelection(true, true);

				await screen.rerender(back);
				await expectSelection(true, true);

				await userEvent.click(screen.getByTestId("a"));
				await expectSelection(false, true);
			});
		});

		describe("bound through the wrapper", () => {
			it("writes the user's selection to the app's binding", async () => {
				const screen = await render(CheckboxGroupWrapped, { mode: "bound", initial: ["a"] });

				await userEvent.click(screen.getByTestId("b"));
				await expect.poll(() => screen.component.getValue()).toEqual(["a", "b"]);

				await screen.rerender({ className: "two", disabled: true });
				await screen.rerender({ disabled: false });
				await expectSelection(true, true);
			});

			it("empties when the binding becomes undefined", async () => {
				const screen = await render(CheckboxGroupWrapped, { mode: "bound", initial: ["a"] });
				await expectSelection(true, false);

				await userEvent.click(screen.getByText("unset"));

				await expectSelection(false, false);
				expect(screen.component.getValue()).toBe(undefined);
			});

			// Known limitation: a binding that only ever held what the group wrote (here
			// `defaultValue`) can't be told from an unbound prop whose local value a re-spread drops, so
			// `undefined` keeps the selection rather than empty an unbound group on every re-spread.
			it("keeps its value when a binding seeded from defaultValue becomes undefined", async () => {
				const screen = await render(CheckboxGroupWrapped, { mode: "bound", defaultValue: ["a"] });
				expect(screen.component.getValue()).toEqual(["a"]);

				await userEvent.click(screen.getByText("unset"));

				expect(screen.component.getValue()).toBe(undefined);
				await expectSelection(true, false);
			});
		});
	});
});
