import { describe, expect, it } from "vitest";

import { drawToasts, type ToastAppProps } from "../../kit/kit-toast.js";

/** Two toasts that stay for a second. */
async function draw(props: ToastAppProps = {}) {
	const toasts = await drawToasts({ provider: { timeout: 1000 }, ...props });
	await toasts.add({ id: "old", title: "Old" });
	await toasts.add({ id: "new", title: "New" });
	return { ...toasts, leave: () => toasts.act(() => toasts.mouse.moveTo(2, 20)) };
}

describe("Toast.Viewport", () => {
	describe.each([{ pageHeight: "100%" }, { pageHeight: 3 }] as const)(
		"over a page as high as $pageHeight",
		(props) => {
			it("is expanded and holds the time of its toasts while the mouse is on it", async () => {
				const { hover, leave, wait, shown, isExpanded } = await draw(props);
				await wait(600);
				expect(isExpanded()).toBe(false);
				await hover("new title");
				expect(isExpanded()).toBe(true);
				await wait(5000);
				expect(shown()).toEqual(["New", "Old"]);
				await leave();
				expect(isExpanded()).toBe(false);
				await wait(399);
				expect(shown()).toEqual(["New", "Old"]);
				await wait(1);
				expect(shown()).toEqual([]);
			});

			it("goes on once a toast that closed left the mouse beside the rest", async () => {
				const { click, wait, shown, isExpanded } = await draw(props);
				await click("old close");
				expect(shown()).toEqual(["New"]);
				expect(isExpanded()).toBe(false);
				await wait(1000);
				expect(shown()).toEqual([]);
			});
		},
	);

	it("holds the time of a toast that comes while the mouse is on it", async () => {
		const { hover, leave, add, wait, shown } = await draw();
		await hover("new title");
		await add({ title: "Late" });
		await wait(5000);
		expect(shown()).toEqual(["Late", "New", "Old"]);
		await leave();
		await wait(1000);
		expect(shown()).toEqual([]);
	});

	it("goes on holding while the mouse closes one toast and is on the next", async () => {
		const { click, wait, shown, isExpanded } = await draw();
		await click("new close");
		expect(shown()).toEqual(["Old"]);
		expect(isExpanded()).toBe(true);
		await wait(5000);
		expect(shown()).toEqual(["Old"]);
	});

	it("isn't held by the mouse on what lies over it", async () => {
		const { props, act, hover, wait, shown } = await draw();
		await hover("new title");
		props.covered = true;
		await act();
		await hover("new title", 2);
		await wait(1000);
		expect(shown()).toEqual([]);
	});

	it("holds the time while the terminal doesn't have the focus", async () => {
		const { act, setup, add, wait, shown } = await draw();
		const { renderer } = setup;
		await wait(600);
		await act(() => renderer.emit("blur"));
		await add({ title: "Late" });
		await wait(5000);
		expect(shown()).toEqual(["Late", "New", "Old"]);
		await act(() => renderer.emit("focus"));
		await wait(0);
		await wait(400);
		expect(shown()).toEqual(["Late"]);
		await wait(600);
		expect(shown()).toEqual([]);
	});

	it("leaves the page the mouse beside its toasts", async () => {
		const { log, click } = await draw();
		await click("first");
		await click("second");
		expect(log).toEqual(["first", "second"]);
	});

	it("isn't held by the mouse once the last toast went under it", async () => {
		const { hover, manager, act, add, wait, shown } = await draw();
		await hover("new title");
		await act(() => manager.close());
		await add({ title: "Next" });
		await hover("first");
		await wait(1000);
		expect(shown()).toEqual([]);
	});
});

describe("Toast.Portal", () => {
	it("shows nothing of its Viewport while there are no toasts", async () => {
		const { manager, act, add, screen } = await drawToasts({ viewport: { border: true } });
		expect(screen().join("")).not.toContain("┌");
		await add({ title: "Saved" });
		expect(screen().join("")).toContain("┌");
		await act(() => manager.close());
		expect(screen().join("")).not.toContain("┌");
	});

	it("lies at the edge its Viewport says, also after the screen changed its size", async () => {
		const { act, setup, add, boxOf } = await drawToasts({
			viewport: { top: undefined, bottom: 1, right: 2 },
		});
		await add({ id: "a", title: "Saved" });
		const [, , , height] = boxOf("viewport");
		expect(boxOf("viewport")).toEqual([38, 23 - height, 20, height]);
		await act(() => setup.resize(80, 30));
		expect(boxOf("viewport")).toEqual([58, 29 - height, 20, height]);
	});

	it("shows a Viewport that says no place at the top left, over the page", async () => {
		const { add, linesOf, boxOf } = await drawToasts({
			viewport: { top: undefined, right: undefined },
		});
		await add({ id: "a", title: "Copied!" });
		expect(linesOf("a title")).toEqual(["Copied!"]);
		expect(boxOf("viewport").slice(0, 2)).toEqual([0, 0]);
	});
});
