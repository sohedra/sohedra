// MenuStore in production: a submenu given `modal` stays silent. The file mocks `esm-env` with
// `DEV: false` (in a file of its own, as a mock applies to the whole module graph).

import type * as EsmEnv from "esm-env";
import { describe, expect, it, vi } from "vitest";

import { createMenu } from "../../kit/kit-menu.svelte.js";

// No `await` in the factory: Svelte's dev build wraps one in its runtime, which the hoisted mock
// runs before.
vi.mock("esm-env", (importOriginal) =>
	importOriginal<typeof EsmEnv>().then((env) => ({ ...env, DEV: false })),
);

describe("MenuStore in production", () => {
	it("does not emit the nested modal warning in production", () => {
		const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
		try {
			const root = createMenu();
			createMenu({ modal: false }, { parent: { type: "menu", store: root.store } });

			expect(warnSpy).not.toHaveBeenCalled();
		} finally {
			warnSpy.mockRestore();
		}
	});
});
