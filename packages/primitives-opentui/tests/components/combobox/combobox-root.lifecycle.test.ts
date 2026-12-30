import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import type { ComboboxRootOpenChangeEventDetails } from "../../../src/index.js";
import { type AppProps, drawCombobox } from "../../kit/kit-combobox.js";

const FRUIT = ["Apple", "Banana", "Cherry"];

/** An `onOpenChange` that keeps the popup mounted after it closed. */
const keepsMounted = (open: boolean, details: ComboboxRootOpenChangeEventDetails) => {
	if (!open) {
		details.preventUnmountOnClose();
	}
};

/** The app, with what `onOpenChangeComplete` told it in `completed`. */
async function draw({ root, ...props }: AppProps = {}) {
	const completed: boolean[] = [];
	const combobox = await drawCombobox({
		...props,
		root: { onOpenChangeComplete: (open) => void completed.push(open), ...root },
	});
	return { ...combobox, completed };
}

describe("Combobox.Root", () => {
	it("tells once that an opening and a close are done, and nothing on mount", async () => {
		const { completed, click, press } = await draw();
		expect(completed).toEqual([]);
		await click("input");
		expect(completed).toEqual([true]);
		await press("Escape");
		expect(completed).toEqual([true, false]);
	});

	it("tells that a close is done after the input's text went back to the value's", async () => {
		const seen: string[] = [];
		const { focus, type, press } = await drawCombobox({
			value: "Banana",
			root: {
				onInputValueChange: (text) => void seen.push(text),
				onOpenChangeComplete: (open) => !open && seen.push("closed"),
			},
		});
		await focus("input");
		await type("x");
		await press("Escape");
		expect(seen).toEqual(["Bananax", "Banana", "closed"]);
	});

	describe("a popup kept mounted by preventUnmountOnClose()", () => {
		it("stays until unmount(), which completes the close once", async () => {
			const { app, completed, act, click, names } = await draw({
				root: { defaultOpen: true, onOpenChange: keepsMounted },
			});
			await click("item Banana");
			expect(app.held().open).toBe(false);
			expect(names()).not.toBeNull();
			expect(completed).toEqual([true]);
			await act(app.unmount);
			expect(names()).toBeNull();
			expect(completed).toEqual([true, false]);
		});

		it("keeps the matches of what was typed until it goes", async () => {
			const { app, act, focus, type, press, names, text } = await draw({
				root: { onOpenChange: keepsMounted },
			});
			await focus("input");
			await type("b");
			await press("Down");
			await press("Enter");
			expect(text()).toBe("Banana");
			expect(names()).toEqual(["Banana"]);
			await act(app.unmount);
			await press("Down");
			expect(names()).toEqual(FRUIT);
		});

		it("unmounts by itself on a close after the app reopened it", async () => {
			const { app, act, press, focus, names } = await draw({
				open: true,
				root: { onOpenChange: keepsMounted },
			});
			await focus("input");
			await press("Escape");
			expect(names()).not.toBeNull();
			await act(() => app.setOpen(true));
			await act(() => app.setOpen(false));
			expect(names()).toBeNull();
		});

		it("takes no key and no click while it is only kept", async () => {
			const { app, log, act, click, press, focus, highlighted } = await draw({
				root: { onOpenChange: keepsMounted },
			});
			await focus("input");
			await press("Down");
			await act(app.close);
			log.length = 0;
			await click("item Banana");
			await focus("before");
			await press("Enter");
			expect(highlighted()).toEqual(["Apple"]);
			expect(log).toEqual(["pressed:before"]);
		});
	});

	it("isn't unmounted by unmount() while it is open", async () => {
		const { app, completed, act, names } = await draw({ root: { defaultOpen: true } });
		await act(app.unmount);
		expect(names()).toEqual(FRUIT);
		await act(app.close);
		expect(names()).toBeNull();
		expect(completed).toEqual([true, false]);
	});

	describe("that goes", () => {
		it("while it is open takes its popup along, and tells the app nothing", async () => {
			const { log, props, act, click, names, app, screen } = await draw({ value: "Banana" });
			await click("input");
			log.length = 0;
			props.mounted = false;
			await act();
			expect(names()).toBeNull();
			expect(app.held().value).toBe("Banana");
			expect(screen().join("\n").trim()).toMatch(/^Before\s+After$/);
			await click("after");
			expect(log).toEqual(["pressed:after"]);
		});

		it("right after it closed doesn't complete the close", async () => {
			const { app, completed, props, act, click } = await draw();
			await click("input");
			await act(() => {
				app.close();
				flushSync();
				props.mounted = false;
			});
			expect(completed).toEqual([true]);
		});
	});

	describe("with `keepMounted` on its Portal", () => {
		it("starts each opening at the top of the list", async () => {
			const { click, press, focus, names } = await draw({
				items: Array.from({ length: 20 }, (_, index) => `Line ${index}`),
				portal: { keepMounted: true },
				list: { maxHeight: 3 },
			});
			await focus("input");
			await press("Up");
			expect(names()).toEqual(["Line 17", "Line 18", "Line 19"]);
			await press("Escape");
			expect(names()).toBeNull();
			await click("input");
			expect(names()).toEqual(["Line 0", "Line 1", "Line 2"]);
		});

		it("leaves Tab and the keys to the rest of the app while it is closed", async () => {
			const { press, focus, focused } = await draw({
				portal: { keepMounted: true },
				popupButton: true,
				removable: true,
			});
			await focus("input");
			await press("Tab");
			expect(focused()).toBe("after");
			await press("Tab");
			expect(focused()).toBe("before");
		});
	});
});
