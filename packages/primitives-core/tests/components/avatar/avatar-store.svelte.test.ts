// AvatarStore: the loading status of the image that claims it, `idle` without one.
import { describe, expect, it } from "vitest";

import { AvatarStore, type ImageLoadingStatus } from "../../../src/components/avatar/index.js";

describe("AvatarStore", () => {
	it("is idle while no image claims it", () => {
		const avatar = new AvatarStore();
		expect(avatar.imageLoadingStatus).toBe("idle");
		expect(avatar.state).toEqual({ imageLoadingStatus: "idle" });
	});

	it("follows the claiming image's status, and goes back to idle when it releases", () => {
		const avatar = new AvatarStore();
		const image = $state<{ imageLoadingStatus: ImageLoadingStatus }>({
			imageLoadingStatus: "loading",
		});
		const release = avatar.image.claim(image, image);
		expect(avatar.imageLoadingStatus).toBe("loading");
		image.imageLoadingStatus = "loaded";
		expect(avatar.state).toEqual({ imageLoadingStatus: "loaded" });
		release();
		expect(avatar.imageLoadingStatus).toBe("idle");
	});

	it("follows the newest image, and an older image's release leaves it alone", () => {
		const avatar = new AvatarStore();
		const first = { imageLoadingStatus: "error" as const };
		const second = { imageLoadingStatus: "loaded" as const };
		const releaseFirst = avatar.image.claim(first, first);
		avatar.image.claim(second, second);
		releaseFirst();
		expect(avatar.imageLoadingStatus).toBe("loaded");
	});
});
