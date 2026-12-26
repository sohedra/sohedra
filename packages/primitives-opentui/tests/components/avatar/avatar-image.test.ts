// Avatar.Image in the terminal: it takes no room until its picture has loaded, unless it is kept
// mounted, and is gone after an error; the fallback shows until then.
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import type { ImageLoadingStatus } from "../../../src/index.js";
import { drawn } from "../../kit/kit-app.js";
import AvatarDemo from "./fixtures/avatar-demo.svelte";

/** One red pixel. */
const PNG = Uint8Array.from(
	atob(
		"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==",
	),
	(character) => character.charCodeAt(0),
);

/** A picture that arrives when the test says so. */
function slowPicture() {
	let arrive = () => {};
	const body = new ReadableStream<Uint8Array>({
		start(controller) {
			arrive = () => {
				controller.enqueue(PNG);
				controller.close();
			};
		},
	});
	return { source: new Response(body), arrive: () => arrive() };
}

async function draw(props: { source?: Uint8Array | Response; keepMounted?: boolean }) {
	const statuses: ImageLoadingStatus[] = [];
	const refs: (OpenTUIElement | null)[] = [];
	const setup = await drawn(AvatarDemo, { ...props, statuses, refs });
	const image = () => setup.renderer.root.findDescendantById("image");
	return {
		statuses,
		image,
		refs,
		async rows() {
			flushSync();
			await setup.renderOnce();
			return setup
				.captureCharFrame()
				.split("\n")
				.map((line) => line.trimEnd());
		},
	};
}

describe("Avatar.Image", () => {
	it("takes the fallback's place once its picture has loaded", async () => {
		const { source, arrive } = slowPicture();
		const { statuses, image, rows } = await draw({ source });
		expect(image()!.visible).toBe(false);
		expect((await rows())[0]).toBe("AB");
		arrive();
		await expect.poll(() => statuses).toEqual(["loading", "loaded"]);
		expect((await rows()).join("")).not.toContain("AB");
		expect(image()!.visible).toBe(true);
	});

	it("takes its room while it loads when it is kept mounted", async () => {
		const { source } = slowPicture();
		const { image, rows } = await draw({ source, keepMounted: true });
		expect(image()!.visible).toBe(true);
		expect((await rows())[2]).toBe("AB");
	});

	it("is gone after an error, and has one without a source", async () => {
		const { statuses, refs, rows } = await draw({ source: Uint8Array.of(1, 2, 3) });
		await expect.poll(() => statuses).toEqual(["loading", "error"]);
		expect((await rows())[0]).toBe("AB");
		expect(refs.at(-1)).toBeNull();
		expect((await draw({})).statuses).toEqual(["error"]);
	});
});
