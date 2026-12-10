// ToggleGroup bound to a user's `$state` array: the empty array it writes to an unset binding is
// the user's to mutate.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import ToggleGroupBoundState from "./fixtures/toggle-group-bound-state.svelte";

describe("ToggleGroup bound to a $state array", () => {
	const toggle = (item: string) => page.getByRole("button", { name: `Toggle ${item}` });

	it("can push onto the empty array it wrote to an unset binding", async () => {
		const screen = await render(ToggleGroupBoundState, {});

		const push = page.getByText("push b", { exact: true }).element() as HTMLElement;
		expect(() => push.click()).not.toThrow();
		await expect.element(toggle("b")).toHaveAttribute("aria-pressed", "true");
		expect(screen.component.getValue()).toEqual(["b"]);
	});
});
