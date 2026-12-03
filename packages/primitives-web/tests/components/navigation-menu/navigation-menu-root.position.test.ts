// NavigationMenu.Root's `side` prop: the popup pins to the edge it grows from.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import NavigationMenuVariants from "./fixtures/navigation-menu-variants.svelte";

describe("NavigationMenu.Root", () => {
	describe("prop: side", () => {
		it.each([
			["left in LTR", "ltr", "left"],
			["inline-start in LTR", "ltr", "inline-start"],
			["inline-end in RTL", "rtl", "inline-end"],
		] as const)(
			"pins the popup to the right edge when side is %s so it grows leftward",
			async (_label, direction, side) => {
				await render(NavigationMenuVariants, { variant: "side", direction, side });

				dispatch(page.getByTestId("trigger-1"), "click");
				await settle();

				const popup = page.getByTestId("popup-root").element();
				expect(popup).toHaveAttribute("data-side", side);
				expect(popup).toHaveStyle({ position: "absolute", top: "0px", right: "0px" });
			},
		);
	});
});
