import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import PopoverOrphan from "./fixtures/popover-orphan.svelte";

describe("A part of a popover out of its place", () => {
	it.each([
		"Portal",
		"Backdrop",
		"Positioner",
		"Popup",
		"Arrow",
		"Title",
		"Description",
		"Close",
		"Viewport",
	] as const)("Popover.%s names Popover.Root in its error", async (part) => {
		await expect(render(PopoverOrphan, { props: { part } })).rejects.toThrow(
			`<Popover.${part}> must be placed within <Popover.Root>`,
		);
	});

	it.each([
		["Positioner", "Popover.Portal"],
		["Popup", "Popover.Positioner"],
		["Arrow", "Popover.Positioner"],
	] as const)("Popover.%s right in the root names %s", async (part, around) => {
		await expect(render(PopoverOrphan, { props: { part, isInRoot: true } })).rejects.toThrow(
			`<Popover.${part}> must be placed within <${around}>`,
		);
	});

	it("Popover.Trigger without a root asks for one or a handle", async () => {
		await expect(render(PopoverOrphan, { props: { part: "Trigger" } })).rejects.toThrow(
			/<Popover\.Trigger> must be .*<Popover\.Root>.*handle/,
		);
	});
});
