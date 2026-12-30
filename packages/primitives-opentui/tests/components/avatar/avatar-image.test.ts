import { describe, expect, it } from "vitest";

import { BROKEN, drawAvatar, PICTURE, slowPicture } from "../../kit/kit-avatar.js";

describe("Avatar.Image", () => {
	it("takes the fallback's place once its picture has loaded", async () => {
		const { source, arrive } = slowPicture();
		const { act, showsImage, fallback, status, boxOf, log } = await drawAvatar({
			image: { source },
		});
		expect([showsImage(), fallback(), status()]).toEqual([false, "AB", "loading"]);
		await act(() => arrive());
		await expect.poll(() => log).toEqual(["loading", "loaded"]);
		await act();
		expect([fallback(), status()]).toEqual([null, "loaded"]);
		expect(boxOf("image")).toEqual([1, 1, 6, 2]);
	});

	it("is gone after an error, and tries again with another source", async () => {
		const { act, props, app, fallback, status, find, log } = await drawAvatar({
			image: { source: BROKEN },
		});
		await expect.poll(() => log).toEqual(["loading", "error"]);
		await act();
		expect([fallback(), status()]).toEqual(["AB!", "error"]);
		expect(find("image")).toBeUndefined();
		expect(app.element()).toBeNull();
		props.image = { source: PICTURE };
		await expect.poll(() => log.slice(2)).toEqual(["loading", "loaded"]);
		await act();
		expect([fallback(), status()]).toEqual([null, "loaded"]);
	});

	it("gives way to the fallback while another picture loads, and without one", async () => {
		const { act, props, showsImage, find, fallback, status, log } = await drawAvatar({
			image: { source: PICTURE },
		});
		await expect.poll(() => log).toEqual(["loading", "loaded"]);
		const { source, arrive } = slowPicture();
		props.image = { source };
		await act();
		expect([showsImage(), fallback(), status()]).toEqual([false, "AB", "loading"]);
		await act(() => arrive());
		await expect.poll(() => log.slice(2)).toEqual(["loading", "loaded"]);
		await act();
		expect(fallback()).toBeNull();
		props.image = {};
		await act();
		expect([fallback(), status()]).toEqual(["AB!", "error"]);
		expect(find("image")).toBeUndefined();
	});

	it("shows the last source given, whichever picture arrives last", async () => {
		const first = slowPicture();
		const second = slowPicture();
		const { act, props, status, log } = await drawAvatar({ image: { source: first.source } });
		props.image = { source: second.source };
		await act();
		await act(() => first.arrive(BROKEN));
		expect(status()).toBe("loading");
		await act(() => second.arrive());
		await expect.poll(() => log).toEqual(["loading", "loaded"]);
	});

	it("keeps its room with keepMounted, while it loads and after an error", async () => {
		const { source, arrive } = slowPicture();
		const { act, showsImage, fallback, boxOf, status, log } = await drawAvatar({
			image: { source, keepMounted: true },
		});
		expect(showsImage()).toBe(true);
		expect(boxOf("fallback")[1]).toBe(3);
		await act(() => arrive(BROKEN));
		await expect.poll(() => log).toEqual(["loading", "error"]);
		await act();
		expect([showsImage(), status()]).toEqual([true, "error"]);
		expect(fallback()).toBe("AB!");
	});

	it("runs the app's own onLoad and onError, which can keep the status as it is", async () => {
		const heard: string[] = [];
		const { props, act, status, log } = await drawAvatar({
			image: { source: BROKEN, onError: () => void heard.push("error") },
		});
		await expect.poll(() => log).toEqual(["loading", "error"]);
		props.image = {
			source: PICTURE,
			onLoad: (image) => {
				heard.push("load");
				image.preventSohedraHandler();
			},
		};
		await expect.poll(() => heard).toEqual(["error", "load"]);
		await act();
		expect(status()).toBe("loading");
	});

	it("leaves the avatar to the fallback as the app takes it away", async () => {
		const { act, props, fallback, status, log } = await drawAvatar({ image: { source: PICTURE } });
		await expect.poll(() => log).toEqual(["loading", "loaded"]);
		props.image = undefined;
		await act();
		expect([fallback(), status()]).toEqual(["AB", "idle"]);
	});
});
