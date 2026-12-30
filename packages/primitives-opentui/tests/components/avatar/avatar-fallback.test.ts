import { describe, expect, it } from "vitest";

import { Avatar } from "../../../src/index.js";
import { drawAvatar, PICTURE, slowPicture } from "../../kit/kit-avatar.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import AvatarMisplaced from "./fixtures/avatar-misplaced.svelte";

describe("Avatar.Fallback", () => {
	it("shows in an avatar without an image", async () => {
		const { fallback, status } = await drawAvatar();
		expect([fallback(), status()]).toEqual(["AB", "idle"]);
	});

	it("waits for its delay, and doesn't show if the picture loads before", async () => {
		const late = await drawAvatar({
			image: { source: slowPicture().source },
			fallback: { delay: 60 },
		});
		expect(late.fallback()).toBeNull();
		await late.wait(80);
		expect(late.fallback()).toBe("AB");
		const early = await drawAvatar({ image: { source: PICTURE }, fallback: { delay: 60 } });
		await expect.poll(() => early.log).toEqual(["loading", "loaded"]);
		await early.wait(80);
		expect(early.fallback()).toBeNull();
	});

	it("shows at once when the delay goes, and stays when it comes back", async () => {
		const { props, act, fallback } = await drawAvatar({ fallback: { delay: 10_000 } });
		expect(fallback()).toBeNull();
		props.fallback = {};
		await act();
		expect(fallback()).toBe("AB");
		props.fallback = { delay: 10_000 };
		await act();
		expect(fallback()).toBe("AB");
	});

	it("leaves no timer as it goes during its delay", async () => {
		const timers = () => process.getActiveResourcesInfo().filter((name) => name === "Timeout");
		const { props, act } = await drawAvatar({ fallback: null });
		const before = timers().length;
		props.fallback = { delay: 10_000 };
		await act();
		expect(timers().length).toBeGreaterThan(before);
		props.fallback = null;
		await act();
		expect(timers()).toHaveLength(before);
	});

	it("starts its delay anew as that changes", async () => {
		const { props, act, fallback, wait } = await drawAvatar({ fallback: { delay: 40 } });
		props.fallback = { delay: 10_000 };
		await act();
		await wait(60);
		expect(fallback()).toBeNull();
	});
});

describe("Avatar's parts", () => {
	it.each(["Image", "Fallback"] as const)("throw for a %s outside a Root", async (name) => {
		await expect(drawScreen(AvatarMisplaced, { part: Avatar[name] })).rejects.toThrow(
			`Sohedra: <Avatar.${name}> must be placed within <Avatar.Root>.`,
		);
	});
});
