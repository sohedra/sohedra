import { fireEvent, render, type ScreenElement } from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import { byId, isShown, stopsIn } from "../../kit/kit-screen.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import AvatarPage from "./fixtures/avatar-page.svelte";

holdTimers();

/** The image, which `screen` leaves out while it is hidden from a screen reader. */
const image = (): ScreenElement | undefined =>
	byId("avatar").children.find(({ tag }) => tag === "image");
const classes = () => String(image()!.attribute("class")).split(" ");

async function draw(props: Partial<ComponentProps<typeof AvatarPage>> = {}) {
	const log: string[] = [];
	const page = await render(AvatarPage, { props: { log, ...props } });
	return { log, ...page };
}
const load = () => fireEvent(image()!, "load", { width: 96, height: 96 });
const fail = () => fireEvent(image()!, "error", { errMsg: "404" });

describe("Avatar.Image", () => {
	it("loads its picture under the fallback, and shows in its place then", async () => {
		const { log } = await draw();
		expect([image()!.attribute("src"), classes()]).toEqual(["ada.png", ["picture", "ui-loading"]]);
		expect(byId("fallback").text).toBe("AL");
		await load();
		expect([isShown("image"), isShown("fallback")]).toEqual([true, false]);
		expect(classes()).toEqual(["picture"]);
		expect([log, byId("state").text]).toEqual([["loading", "loaded"], "loaded with an image"]);
	});

	it("goes when its picture can't be loaded, and leaves the fallback", async () => {
		const { log } = await draw();
		await fail();
		expect([image(), byId("fallback").text]).toEqual([undefined, "AL"]);
		expect([log, byId("state").text]).toEqual([["loading", "error"], "error without an image"]);
	});

	it("tries again with the next source after an error", async () => {
		const { log, rerender } = await draw();
		await fail();
		await rerender({ src: "ada-small.png" });
		expect(image()!.attribute("src")).toBe("ada-small.png");
		await load();
		expect([isShown("image"), log]).toEqual([true, ["loading", "error", "loading", "loaded"]]);
	});

	it.each([null, ""])("is an error without a source, given %j", async (src) => {
		const { log } = await draw({ src });
		expect([image(), byId("fallback").text, log]).toEqual([undefined, "AL", ["error"]]);
	});

	it("gives way to the fallback again while another picture loads", async () => {
		const { log, rerender } = await draw();
		await load();
		await rerender({ src: "grace.png" });
		expect([isShown("image"), isShown("fallback")]).toEqual([false, true]);
		await load();
		expect([isShown("image"), isShown("fallback")]).toEqual([true, false]);
		expect(log).toEqual(["loading", "loaded", "loading", "loaded"]);
	});

	it("hears nothing more of the picture before", async () => {
		const { log, rerender } = await draw();
		const before = image();
		await rerender({ src: "grace.png" });
		expect(image()).not.toBe(before);
		expect(log).toEqual(["loading"]);
	});

	it("stays after an error with `keepMounted`, with a class for it", async () => {
		const { log } = await draw({ image: { keepMounted: true } });
		await fail();
		expect([classes(), byId("fallback").text]).toEqual([["picture", "ui-error"], "AL"]);
		expect(log).toEqual(["loading", "error"]);
	});

	it("stays without a source with `keepMounted`", async () => {
		await draw({ src: null, image: { keepMounted: true } });
		expect(classes()).toEqual(["picture", "ui-error"]);
	});

	it("runs the app's own handlers first, which can keep its status", async () => {
		const heard: string[] = [];
		const { log } = await draw({
			image: {
				keepMounted: true,
				onload(event) {
					heard.push(`${event.detail.width} wide`);
					event.preventSohedraHandler();
				},
				onerror: () => void heard.push("error"),
			},
		});
		await load();
		expect([heard, log, isShown("fallback")]).toEqual([["96 wide"], ["loading"], true]);
		await fail();
		expect([heard, log]).toEqual([
			["96 wide", "error"],
			["loading", "error"],
		]);
	});

	it("starts from a style of its own once it has loaded, and ends with one", async () => {
		const seen: string[] = [];
		const follow: AvatarStyle = ({ transitionStatus }) => {
			seen.push(transitionStatus ?? "settled");
			return "picture";
		};
		const { rerender } = await draw({ image: { class: follow } });
		await load();
		expect(seen.filter((each, index) => each !== seen[index - 1])).toEqual([
			"settled",
			"starting",
			"settled",
		]);
		startTransitions();
		await rerender({ src: null });
		expect(classes()).toEqual(["picture", "ui-ending-style"]);
		expect(isShown("fallback")).toBe(true);
		await later(1000);
		await fireEvent(image()!, "transitionend");
		expect(image()).toBeUndefined();
	});
});

type AvatarStyle = (state: { transitionStatus: string | undefined }) => string;

describe("Avatar.Fallback", () => {
	it("waits for its delay, and is there until the image has loaded", async () => {
		await draw({ fallback: { delay: 300 } });
		await later(200);
		expect(isShown("fallback")).toBe(false);
		await later(100);
		expect(isShown("fallback")).toBe(true);
		await load();
		expect(isShown("fallback")).toBe(false);
	});

	it("never shows for a picture that loads within its delay", async () => {
		await draw({ fallback: { delay: 300 } });
		await load();
		await later(400);
		expect(isShown("fallback")).toBe(false);
	});

	it("shows once the app takes its delay away, and stays with another", async () => {
		const { rerender } = await draw({ fallback: { delay: 300 } });
		await rerender({ fallback: { delay: 0 } });
		expect(isShown("fallback")).toBe(true);
		await rerender({ fallback: { delay: 300 } });
		expect(isShown("fallback")).toBe(true);
	});

	it("is back when the app takes the image away", async () => {
		const { rerender } = await draw();
		await load();
		await rerender({ hasImage: false });
		expect([isShown("fallback"), byId("state").text]).toEqual([true, "idle without an image"]);
	});

	it("goes with an avatar that the app takes away before its delay is over", async () => {
		const { rerender, log } = await draw({ fallback: { delay: 300 } });
		await rerender({ hasAvatar: false });
		await later(400);
		expect([byId("page").children, log]).toEqual([[], ["loading"]]);
	});
});

describe("Avatar for a screen reader", () => {
	it("is its fallback until the image has loaded, then the image by its label", async () => {
		const { rerender } = await draw({ image: { keepMounted: true } });
		expect(image()!.attribute("accessibility-elements-hidden")).toBe(true);
		expect(stopsIn(byId("fallback"))).toEqual(["AL"]);
		await load();
		const shown = byId("image");
		expect(shown.attribute("accessibility-label")).toBe("Ada Lovelace");
		expect(shown.attribute("accessibility-traits")).toBe("image");
		await rerender({ src: "grace.png" });
		expect(image()!.attribute("accessibility-elements-hidden")).toBe(true);
	});
});
