import { describe, expect, it } from "vitest";

import { Toast } from "../../../src/index.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import ToastMisplaced from "./fixtures/toast-misplaced.svelte";

const toast = { id: "a", title: "A" };

describe("Toast", () => {
	it.each([
		{ name: "Viewport", at: "nothing", needs: "Provider" },
		{ name: "Portal", at: "nothing", needs: "Provider" },
		{ name: "Root", at: "nothing", needs: "Provider" },
		{ name: "Content", at: "provider", needs: "Root" },
		{ name: "Title", at: "provider", needs: "Root" },
		{ name: "Description", at: "provider", needs: "Root" },
		{ name: "Action", at: "provider", needs: "Root" },
		{ name: "Close", at: "provider", needs: "Root" },
		{ name: "Arrow", at: "provider", needs: "Positioner" },
	] as const)("throws for a $name outside a $needs", async ({ name, at, needs }) => {
		await expect(
			drawScreen(ToastMisplaced, { part: Toast[name], at, props: { toast } }),
		).rejects.toThrow(`Sohedra: <Toast.${name}> must be placed within <Toast.${needs}>.`);
	});

	it("throws for `useToastManager` outside a Provider", async () => {
		await expect(drawScreen(ToastMisplaced, { usesManager: true })).rejects.toThrow(
			"useToastManager",
		);
	});
});
