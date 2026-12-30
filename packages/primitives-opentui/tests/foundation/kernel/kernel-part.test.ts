// Part's merge in the terminal: a user's option replaces the part's own, not one the part keeps in
// `after`, and no option of the user's shows a hidden part.
import { describe, expect, it } from "vitest";

import { drawn } from "../../kit/kit-app.js";
import KernelPart from "./fixtures/kernel-part.svelte";

async function rows(props: Record<string, unknown>): Promise<string[]> {
	const setup = await drawn(KernelPart, props);
	await setup.renderOnce();
	return setup
		.captureCharFrame()
		.split("\n")
		.map((line) => line.trimEnd());
}

describe("Part", () => {
	it("lets the user's options replace its own, and keeps those in after", async () => {
		expect((await rows({}))[0]).toBe(" part");
		expect((await rows({ user: { paddingLeft: 3, paddingTop: 2 } }))[0]).toBe("   part");
	});

	it("hides whatever the user's visible says", async () => {
		expect((await rows({ hidden: true, user: { visible: true } })).join("")).toBe("");
	});
});
