// Avatar.Image on Lynx: its element loads the picture, so it is there while it loads, hidden from a
// screen reader, and gone after an error; the fallback shows until it has loaded.
import type { LynxElement } from "@sohedra/svelte-lynx";
import { fireEvent, render, screen, type ScreenElement } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import type { ImageLoadingStatus } from "../../../src/index.js";
import { startTransitions } from "../../kit/kit-animations.js";
import AvatarDemo from "./fixtures/avatar-demo.svelte";

/** The image, which `screen` leaves out while it is hidden from a screen reader. */
const image = (refs: (LynxElement | null)[]) => refs.at(-1);

async function draw(props: { src?: string; keepMounted?: boolean } = { src: "a.png" }) {
	const statuses: ImageLoadingStatus[] = [];
	const refs: (LynxElement | null)[] = [];
	const { rerender } = await render(AvatarDemo, { props: { ...props, statuses, refs } });
	return { rerender, statuses, refs };
}

describe("Avatar.Image", () => {
	it("shows in the fallback's place once it has loaded, and is read then", async () => {
		const { statuses, rerender } = await draw({ src: "a.png", keepMounted: true });
		expect(screen.getByTestId("fallback")).toHaveTextContent("AB");
		expect(screen.queryByTestId("image")).toBeNull();
		const hidden = hiddenImage();
		expect(hidden.attribute("class")).toBe("picture ui-loading");
		await fireEvent(hidden, "load", { width: 10, height: 10 });
		expect(statuses).toEqual(["loading", "loaded"]);
		expect(screen.queryByTestId("fallback")).toBeNull();
		expect(screen.getByTestId("image").attribute("accessibility-traits")).toBe("image");
		await rerender({ src: "b.png" });
		expect(statuses).toEqual(["loading", "loaded", "loading"]);
	});

	it("is there while it loads, and gone after an error", async () => {
		const { statuses, refs } = await draw();
		expect(image(refs)).not.toBeNull();
		await fireEvent(hiddenImage(), "error", { errMsg: "no" });
		await expect.poll(() => image(refs)).toBeNull();
		expect(statuses).toEqual(["loading", "error"]);
		expect(screen.getByTestId("fallback")).toHaveTextContent("AB");
	});

	it("hears nothing more of the picture before the last", async () => {
		const { statuses, rerender } = await draw({ src: "a.png", keepMounted: true });
		const first = hiddenImage();
		await rerender({ src: "b.png" });
		expect(hiddenImage()).not.toBe(first);
		expect(statuses).toEqual(["loading"]);
	});

	it("stays while it animates out, once it has no picture any more", async () => {
		const { statuses, refs, rerender } = await draw();
		await fireEvent(hiddenImage(), "load", { width: 10, height: 10 });
		startTransitions();
		await rerender({ src: undefined });
		await expect.poll(() => statuses.at(-1)).toBe("error");
		await new Promise((resolve) => setTimeout(resolve, 60));
		expect(image(refs)).not.toBeNull();
		await fireEvent(hiddenImage(), "transitionend");
		await expect.poll(() => image(refs)).toBeNull();
	});

	it("has an error without a source", async () => {
		const { statuses } = await draw({});
		expect(statuses).toEqual(["error"]);
	});
});

/** The image in the page's tree, also while it is hidden. */
function hiddenImage(): ScreenElement {
	return screen.getByTestId("root").children.find(({ tag }) => tag === "image")!;
}
