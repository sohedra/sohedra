// NavigationMenu.Positioner: the layout viewport it shifts within, and its refusal outside a Portal.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";

import type * as Positioner from "#lib/foundation/position/position-positioner.svelte.js";

import NavigationMenuPartErrors from "./fixtures/navigation-menu-part-errors.svelte";
import NavigationMenuPositionerInPortal from "./fixtures/navigation-menu-positioner-in-portal.svelte";

const positionerSpy = vi.hoisted(() => vi.fn());

// The Positioner's options as the part passes them on; the spy records them and calls through.
vi.mock("#lib/foundation/position/position-positioner.svelte.js", async (importOriginal) => {
	const actual = await importOriginal<typeof Positioner>();
	return {
		...actual,
		usePositioner: ((...args: Parameters<typeof actual.usePositioner>) => {
			positionerSpy(args[1]());
			return actual.usePositioner(...args);
		}) satisfies typeof actual.usePositioner,
	};
});

describe("NavigationMenu.Positioner", () => {
	beforeEach(() => {
		positionerSpy.mockClear();
	});

	it("uses the layout viewport", async () => {
		await render(NavigationMenuPositionerInPortal);

		expect(positionerSpy.mock.lastCall?.[0].shift).toEqual({
			rootBoundary: "layoutViewport",
		});
	});

	it("throws a descriptive error when rendered outside <NavigationMenu.Portal>", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(NavigationMenuPartErrors, { variant: "positioner" })).rejects.toThrow(
				"Sohedra: <NavigationMenu.Positioner> must be placed within <NavigationMenu.Portal>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});
});
