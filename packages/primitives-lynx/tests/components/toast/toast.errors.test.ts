import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import ToastOrphan from "./fixtures/toast-orphan.svelte";

describe("A part of a toast out of its place", () => {
	it.each(["Portal", "Viewport", "Root", "Positioner"] as const)(
		"Toast.%s names Toast.Provider in its error",
		async (part) => {
			await expect(render(ToastOrphan, { props: { part } })).rejects.toThrow(
				`<Toast.${part}> must be placed within <Toast.Provider>`,
			);
		},
	);

	it.each([
		["Content", "Toast.Root"],
		["Title", "Toast.Root"],
		["Description", "Toast.Root"],
		["Action", "Toast.Root"],
		["Close", "Toast.Root"],
		["Arrow", "Toast.Positioner"],
	] as const)("Toast.%s right in the provider names %s", async (part, around) => {
		await expect(render(ToastOrphan, { props: { part, isInProvider: true } })).rejects.toThrow(
			`<Toast.${part}> must be placed within <${around}>`,
		);
	});

	it("useToastManager does too", async () => {
		await expect(render(ToastOrphan, { props: { part: "manager" } })).rejects.toThrow(
			/useToastManager.*Toast\.Provider/,
		);
	});
});
