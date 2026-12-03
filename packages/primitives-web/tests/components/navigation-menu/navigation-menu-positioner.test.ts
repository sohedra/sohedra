// NavigationMenu.Positioner: the layout viewport it shifts within, and its refusal outside a Portal.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";

import type * as Middleware from "#lib/foundation/position/position-positioner-middleware.js";

import NavigationMenuPartErrors from "./fixtures/navigation-menu-part-errors.svelte";
import NavigationMenuPositionerInPortal from "./fixtures/navigation-menu-positioner-in-portal.svelte";

const middlewareSpy = vi.hoisted(() => vi.fn());

// The Positioner builds its middleware from its options; the spy records them and calls through.
vi.mock("#lib/foundation/position/position-positioner-middleware.js", async (importOriginal) => {
	const actual = await importOriginal<typeof Middleware>();
	return {
		...actual,
		createPositionerMiddleware: ((
			...args: Parameters<typeof actual.createPositionerMiddleware>
		) => {
			middlewareSpy(args[0]);
			return actual.createPositionerMiddleware(...args);
		}) satisfies typeof actual.createPositionerMiddleware,
	};
});

describe("NavigationMenu.Positioner", () => {
	beforeEach(() => {
		middlewareSpy.mockClear();
	});

	it("uses the layout viewport", async () => {
		await render(NavigationMenuPositionerInPortal);

		expect(middlewareSpy.mock.lastCall?.[0].shift).toEqual({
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
