import { describe, expect, it } from "vitest";

import { drawToasts, type ToastAppProps } from "../../kit/kit-toast.js";

/** Two toasts, and focus on the page's second button. */
async function draw(props: ToastAppProps = {}) {
	const toasts = await drawToasts(props);
	await toasts.add({ id: "old", title: "Old" });
	await toasts.add({ id: "new", title: "New" });
	await toasts.focus("second");
	return toasts;
}

describe("Toast.Viewport", () => {
	it("takes focus on F6, has Tab go through its toasts, and gives focus back after the last", async () => {
		const { f6, press, focused, isExpanded } = await draw();
		await f6();
		expect(focused()).toBe("viewport");
		expect(isExpanded()).toBe(true);
		const seen: (string | null)[] = [];
		for (let i = 0; i < 5; i++) {
			await press("Tab");
			seen.push(focused());
		}
		expect(seen.slice(0, 4)).toEqual(["new", "new close", "old", "old close"]);
		expect(seen[4]).toBe("first");
		expect(isExpanded()).toBe(false);
	});

	it("gives focus back on F6 and on Shift+Tab from its start", async () => {
		const { f6, press, focused } = await draw();
		await f6();
		await f6();
		expect(focused()).toBe("second");
		await f6();
		await press("Tab");
		await press("Tab");
		await f6();
		expect(focused()).toBe("second");
		await f6();
		await press("Tab", { shift: true });
		expect(focused()).toBe("second");
	});

	it("takes focus where nothing had it, and lets it go again", async () => {
		const { act, setup, f6, press, focused } = await draw();
		const letGo = () => act(() => setup.renderer.currentFocusedRenderable?.blur());
		await letGo();
		await f6();
		await press("Tab");
		expect(focused()).toBe("new");
		await f6();
		expect(focused()).toBeNull();
		await f6();
		await press("Tab");
		await press("Tab", { shift: true });
		expect(focused()).toBe("second");
		await letGo();
		await f6();
		const seen: (string | null)[] = [];
		for (let i = 0; i < 6; i++) {
			await press("Tab");
			seen.push(focused());
		}
		expect(seen).toEqual(["new", "new close", "old", "old close", "first", "second"]);
	});

	it("doesn't go back on F6 to where an earlier F6 came from", async () => {
		const { f6, focus, click, focused } = await draw();
		await f6();
		await f6();
		await focus("first");
		await click("new title");
		expect(focused()).toBe("new");
		await f6();
		expect(focused()).not.toBe("second");
	});

	it("leaves F6 alone while it is empty, or when the app prevented it", async () => {
		const { manager, act, setup, f6, focused } = await draw();
		const prevent = (key: { name: string; preventDefault(): void }) => {
			if (key.name === "f6") {
				key.preventDefault();
			}
		};
		setup.renderer.keyInput.prependListener("keypress", prevent);
		await f6();
		expect(focused()).toBe("second");
		setup.renderer.keyInput.off("keypress", prevent);
		await act(() => manager.close());
		await f6();
		expect(focused()).toBe("second");
	});

	it("isn't in the page's Tab order", async () => {
		const { press, focused } = await draw();
		await press("Tab");
		expect(focused()).toBe("first");
		await press("Tab");
		expect(focused()).toBe("second");
	});

	it("holds the time of its toasts while a key brought focus in", async () => {
		const { f6, wait, shown, isExpanded } = await draw({ provider: { timeout: 1000 } });
		await wait(500);
		await f6();
		await wait(5000);
		expect(shown()).toEqual(["New", "Old"]);
		await f6();
		expect(isExpanded()).toBe(false);
		await wait(500);
		expect(shown()).toEqual([]);
	});

	describe("as a toast with focus closes", () => {
		it("gives focus to the next one, then the one before, and back after the last", async () => {
			const { add, f6, press, focused } = await draw();
			await add({ id: "newest", title: "Newest" });
			await f6();
			await press("Tab");
			await press("Tab");
			await press("Tab");
			expect(focused()).toBe("new");
			await press("Escape");
			expect(focused()).toBe("old");
			await press("Escape");
			expect(focused()).toBe("newest");
			await press("Escape");
			expect(focused()).toBe("second");
		});

		it("does so too from its Close, with a key", async () => {
			const { f6, press, focused, shown } = await draw();
			await f6();
			await press("Tab");
			await press("Tab");
			await press("Enter");
			expect(shown()).toEqual(["Old"]);
			expect(focused()).toBe("old");
		});

		it("gives focus back when the app closes them all", async () => {
			const { act, manager, f6, press, focused } = await draw();
			await f6();
			await press("Tab");
			await act(() => manager.close());
			expect(focused()).toBe("second");
		});

		it("lets focus go when what had it before is gone", async () => {
			const { props, act, f6, press, focused, shown } = await draw();
			await f6();
			await press("Tab");
			props.field = false;
			await act();
			await press("Escape");
			await press("Escape");
			expect(shown()).toEqual([]);
			expect(focused()).toBeNull();
			await press("Tab");
			expect(focused()).toBe("first");
		});

		it("gives focus back where it was before the mouse pressed its Close", async () => {
			const { click, focused, shown } = await draw();
			await click("new close");
			expect(focused()).toBe("second");
			await click("old close");
			expect(focused()).toBe("second");
			expect(shown()).toEqual([]);
		});
	});
});
