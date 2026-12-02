// Drawer.VirtualKeyboardProvider and the keyboard's geometry: scroll slack for shadow roots and
// textareas, the inset, a tap while the keyboard is open, and fields moving between scroll
// containers.

import { createRawSnippet } from "svelte";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import {
	defineScrollSize,
	instantScrollTo,
	mockVisualViewport,
	mockWindowInnerHeight,
	rectFrom,
} from "../../kit/kit-viewport.js";
import DrawerKeyboardCase from "./fixtures/drawer-keyboard-case.svelte";

const html = (markup: string) => createRawSnippet(() => ({ render: () => markup.trim() }));
const SCROLL_STYLE = "height: 420px; overflow-y: auto; padding-bottom: 20px";

/** An 800px layout viewport and a visual viewport of `height`, restored after the test. */
function keyboardViewport(height = 800) {
	const restoreInnerHeight = mockWindowInnerHeight(800);
	const visualViewport = mockVisualViewport(height);
	onTestFinished(() => {
		visualViewport.restore();
		restoreInnerHeight();
	});
	return visualViewport;
}

/** A 40px field `top` px down the scroll container's content. */
function placeField(field: HTMLElement, scroll: HTMLElement, top: number) {
	field.getBoundingClientRect = () => rectFrom(top - scroll.scrollTop, top + 40 - scroll.scrollTop);
}

function expectCentered(field: HTMLElement, scroll: HTMLElement, keyboardHeight: number) {
	const scrollRect = scroll.getBoundingClientRect();
	const fieldRect = field.getBoundingClientRect();
	const fieldCenter = (fieldRect.top + fieldRect.bottom) / 2;
	expect(fieldCenter).toBeCloseTo((scrollRect.top + keyboardHeight) / 2, 0);
}

describe("Drawer.VirtualKeyboardProvider", () => {
	it("adds scroll slack to a light-DOM scroller for an input inside a shadow root", async () => {
		const visualViewport = keyboardViewport();
		await render(DrawerKeyboardCase, {
			content: "content-body",
			contentStyle: `${SCROLL_STYLE}; overflow-anchor: auto`,
			body: html(`
				<div style="display: contents">
					<div style="height: 900px"></div>
					<div data-testid="host"></div>
				</div>
			`),
		});

		const scroll = page.getByTestId("scroll").element() as HTMLElement;
		const host = page.getByTestId("host").element();
		const shadowRoot = host.attachShadow({ mode: "open" });
		const input = document.createElement("input");
		input.type = "text";
		shadowRoot.append(input);

		defineScrollSize(scroll, 420, 1200);
		scroll.getBoundingClientRect = () => rectFrom(300, 720);
		placeField(input, scroll, 650);
		instantScrollTo(scroll);

		// No reveal of the browser's own: WebKit's lands a frame or more later and would undo the
		// alignment under test.
		input.focus({ preventScroll: true });
		scroll.scrollTop = 0;
		visualViewport.resize(500);
		await settle();

		// Slack reaches the light-DOM scroller even though the input lives in a shadow root.
		await vi.waitFor(() =>
			expect(Number.parseFloat(scroll.style.paddingBottom)).toBeGreaterThan(20),
		);
		await vi.waitFor(() => expect(scroll.style.overflowAnchor).toBe("none"));
		await vi.waitFor(() => expectCentered(input, scroll, 500));
	});

	it("adds keyboard scroll slack to a potential scroll ancestor for textareas", async () => {
		const visualViewport = keyboardViewport();
		await render(DrawerKeyboardCase, {
			content: "body",
			body: html(`
				<div data-testid="scroll" style="${SCROLL_STYLE}">
					<div style="height: 300px"></div>
					<textarea data-testid="textarea"></textarea>
				</div>
			`),
		});

		const scroll = page.getByTestId("scroll").element() as HTMLElement;
		const textarea = page.getByTestId("textarea").element();
		defineScrollSize(scroll, 420, 420);
		defineScrollSize(textarea, 88, 88);
		scroll.getBoundingClientRect = () => rectFrom(300, 720);
		textarea.getBoundingClientRect = () => rectFrom(650, 690);

		textarea.focus();
		visualViewport.resize(500);
		await settle();

		await vi.waitFor(() =>
			expect(Number.parseFloat(scroll.style.paddingBottom)).toBeGreaterThan(20),
		);
		await vi.waitFor(() => expect(textarea.style.paddingBottom).toBe(""));
	});

	it("adds keyboard scroll slack to the scroll container, not an overflowing textarea", async () => {
		const visualViewport = keyboardViewport();
		await render(DrawerKeyboardCase, {
			content: "body",
			body: html(`
				<div data-testid="scroll" style="${SCROLL_STYLE}">
					<div style="height: 300px"></div>
					<textarea data-testid="textarea">${"line\n".repeat(40)}</textarea>
				</div>
			`),
		});

		const scroll = page.getByTestId("scroll").element();
		const textarea = page.getByTestId("textarea").element();
		defineScrollSize(scroll, 420, 800);
		// The textarea's own content overflows: scrolling it can't move its box above the keyboard.
		defineScrollSize(textarea, 88, 600);
		scroll.getBoundingClientRect = () => rectFrom(300, 720);
		textarea.getBoundingClientRect = () => rectFrom(650, 690);

		textarea.focus();
		visualViewport.resize(500);
		await settle();

		await vi.waitFor(() =>
			expect(Number.parseFloat(scroll.style.paddingBottom)).toBeGreaterThan(20),
		);
		expect(textarea.style.paddingBottom).toBe("");
	});

	it("sets the keyboard inset CSS variable for a focused input without a scroll target", async () => {
		const visualViewport = keyboardViewport();
		await render(DrawerKeyboardCase, {
			content: "body",
			body: html(`<div><input data-testid="input" type="text" /></div>`),
		});

		const viewport = page.getByTestId("viewport").element();
		const popup = page.getByTestId("popup").element();
		const input = page.getByTestId("input").element();

		input.focus();
		visualViewport.resize(500);
		await settle();

		await vi.waitFor(() =>
			expect(viewport.style.getPropertyValue("--drawer-keyboard-inset")).toBe("300px"),
		);
		await vi.waitFor(() =>
			expect(getComputedStyle(popup).getPropertyValue("--drawer-keyboard-inset")).toBe("300px"),
		);

		input.blur();
		await settle();

		await vi.waitFor(() =>
			expect(viewport.style.getPropertyValue("--drawer-keyboard-inset")).toBe("0px"),
		);
	});

	it("captures focusin targets through a shadow root", async () => {
		const visualViewport = keyboardViewport();
		await render(DrawerKeyboardCase, {
			content: "body",
			body: html(`<div data-testid="host"></div>`),
		});

		const viewport = page.getByTestId("viewport").element();
		const host = page.getByTestId("host").element();
		const shadowRoot = host.attachShadow({ mode: "open" });
		const input = document.createElement("input");
		input.type = "text";
		shadowRoot.append(input);

		input.focus();
		visualViewport.resize(500);
		await settle();

		await vi.waitFor(() =>
			expect(viewport.style.getPropertyValue("--drawer-keyboard-inset")).toBe("300px"),
		);
	});

	it("keeps the keyboard inset when focus moves directly to another keyboard input", async () => {
		const visualViewport = keyboardViewport();
		await render(DrawerKeyboardCase, {
			content: "body",
			body: html(`
				<div>
					<input data-testid="input-a" type="text" />
					<input data-testid="input-b" type="text" />
				</div>
			`),
		});

		const viewport = page.getByTestId("viewport").element();
		const inputA = page.getByTestId("input-a").element();
		const inputB = page.getByTestId("input-b").element();

		inputA.focus();
		visualViewport.resize(500);
		await settle();

		await vi.waitFor(() =>
			expect(viewport.style.getPropertyValue("--drawer-keyboard-inset")).toBe("300px"),
		);

		// A focusout on its own (no focusin after it) towards another keyboard input keeps the inset.
		inputA.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: inputB }));
		await settle();

		await vi.waitFor(() =>
			expect(viewport.style.getPropertyValue("--drawer-keyboard-inset")).toBe("300px"),
		);
	});

	it("activates an item on the first tap while the keyboard is open", async () => {
		const visualViewport = keyboardViewport();
		const onClick = vi.fn();
		await render(DrawerKeyboardCase, {
			content: "body",
			popupStyle: "position: fixed; left: 0; top: calc(360px - var(--drawer-keyboard-inset, 0px))",
			body: html(`
				<div style="display: contents">
					<input data-testid="input" type="text" />
					<button data-testid="item" type="button" style="display: block; width: 200px; height: 40px">Select item</button>
				</div>
			`),
		});

		const viewport = page.getByTestId("viewport").element();
		page.getByTestId("item").element().addEventListener("click", onClick);
		page.getByTestId("input").element().focus();
		visualViewport.resize(500);
		await settle();
		await vi.waitFor(() =>
			expect(viewport.style.getPropertyValue("--drawer-keyboard-inset")).toBe("300px"),
		);

		const item = page.getByTestId("item").element();
		const itemRect = item.getBoundingClientRect();
		const x = itemRect.left + itemRect.width / 2;
		const y = itemRect.top + itemRect.height / 2;

		// A tap's mousedown moves focus, then mouseup and click are hit-tested at the tap point in
		// the same task: a synchronous inset reset would move the item away before they land.
		dispatch(item, "mousedown");
		item.focus();
		const target = document.elementFromPoint(x, y)!;
		dispatch(target, "mouseup");
		await userEvent.click(target);

		expect(onClick).toHaveBeenCalledTimes(1);
		await vi.waitFor(() =>
			expect(viewport.style.getPropertyValue("--drawer-keyboard-inset")).toBe("0px"),
		);
	});

	it("overrides the incoming field geometry when focus moves without a tap while the keyboard is open", async () => {
		const visualViewport = keyboardViewport();
		await render(DrawerKeyboardCase, {
			content: "body",
			body: html(`
				<div style="display: contents">
					<input data-testid="first" type="text" />
					<input data-testid="second" type="text" />
				</div>
			`),
		});

		const first = page.getByTestId("first").element();
		const second = page.getByTestId("second").element();

		first.focus();
		visualViewport.resize(500);
		await settle();

		// The provider's capture-phase focusout listener runs before this bubble-phase one.
		let transformDuringFocusChange: string | null = null;
		const onFocusOut = () => {
			transformDuringFocusChange = second.style.transform;
		};
		document.addEventListener("focusout", onFocusOut);
		onTestFinished(() => document.removeEventListener("focusout", onFocusOut));
		const blurSpy = vi.spyOn(second, "blur");
		const focusSpy = vi.spyOn(second, "focus");
		const onFocus = vi.fn();
		second.addEventListener("focus", onFocus);
		let optionsDuringFocusIn: FocusOptions | undefined;
		second.addEventListener("focusin", () => {
			optionsDuringFocusIn = focusSpy.mock.lastCall?.[0];
		});

		// The iOS keyboard's next-field arrow: focus moves with no touch events.
		second.focus();
		await settle();

		expect(transformDuringFocusChange).toContain("translateY");
		expect(second.style.transform).toBe("");
		expect(second.style.opacity).toBe("");
		expect(blurSpy).not.toHaveBeenCalled();
		// The native focus request is recorded between focus and focusin: it is protected during
		// focus without another focus/blur cycle.
		expect(optionsDuringFocusIn).toEqual({ preventScroll: true });
		expect(focusSpy).toHaveBeenCalledTimes(2);
		expect(onFocus).toHaveBeenCalledTimes(1);
		expect(second).toHaveFocus();
	});

	it("does not treat a small visual viewport reduction as the software keyboard", async () => {
		const visualViewport = keyboardViewport();
		await render(DrawerKeyboardCase, {
			content: "content-body",
			contentStyle: SCROLL_STYLE,
			body: html(`
				<div style="display: contents">
					<div style="height: 900px"></div>
					<input data-testid="input" type="text" />
				</div>
			`),
		});

		const viewport = page.getByTestId("viewport").element();
		const scroll = page.getByTestId("scroll").element();
		const input = page.getByTestId("input").element();
		defineScrollSize(scroll, 420, 1200);

		// 50px is below the 60px keyboard threshold: browser chrome moving, not the keyboard.
		input.focus();
		visualViewport.resize(750);
		await settle();

		await vi.waitFor(() =>
			expect(viewport.style.getPropertyValue("--drawer-keyboard-inset")).toBe("0px"),
		);
		expect(scroll.style.paddingBottom).toBe("20px");
		expect(scroll.style.overflowAnchor).toBe("");
	});

	it("computes the keyboard inset from a non-zero visual viewport offset", async () => {
		const visualViewport = keyboardViewport();
		await render(DrawerKeyboardCase, { content: "input" });

		const viewport = page.getByTestId("viewport").element();
		const input = page.getByTestId("input").element();

		input.focus();
		// The visual viewport shrinks to 500 and is offset 40px down within the layout viewport.
		visualViewport.scroll(40, 500);
		await settle();

		// inset = innerHeight - min(innerHeight, offsetTop + height) = 800 - (40 + 500) = 260.
		await vi.waitFor(() =>
			expect(viewport.style.getPropertyValue("--drawer-keyboard-inset")).toBe("260px"),
		);
	});

	it("restores the previous scroll slack when focus moves to a different scroll container", async () => {
		const visualViewport = keyboardViewport();
		await render(DrawerKeyboardCase, {
			content: "body",
			body: html(`
				<div style="display: contents">
					<div data-testid="scroll1" style="height: 200px; overflow-y: auto; padding-bottom: 10px">
						<div style="height: 600px"></div>
						<input data-testid="input1" type="text" />
					</div>
					<div data-testid="scroll2" style="height: 200px; overflow-y: auto; padding-bottom: 10px">
						<div style="height: 600px"></div>
						<input data-testid="input2" type="text" />
					</div>
				</div>
			`),
		});

		const scroll1 = page.getByTestId("scroll1").element();
		const scroll2 = page.getByTestId("scroll2").element();
		const input1 = page.getByTestId("input1").element();
		const input2 = page.getByTestId("input2").element();
		for (const scroll of [scroll1, scroll2]) {
			defineScrollSize(scroll, 200, 800);
		}
		// Both containers extend below the reduced viewport bottom (500), so each needs slack.
		scroll1.getBoundingClientRect = () => rectFrom(520, 560);
		scroll2.getBoundingClientRect = () => rectFrom(560, 600);
		input1.getBoundingClientRect = () => rectFrom(540, 580);
		input2.getBoundingClientRect = () => rectFrom(580, 620);

		input1.focus();
		visualViewport.resize(500);
		await settle();

		await vi.waitFor(() =>
			expect(Number.parseFloat(scroll1.style.paddingBottom)).toBeGreaterThan(10),
		);

		input2.focus();
		await settle();

		await vi.waitFor(() =>
			expect(Number.parseFloat(scroll2.style.paddingBottom)).toBeGreaterThan(10),
		);
		expect(scroll1.style.paddingBottom).toBe("10px");
		expect(scroll1.style.overflowAnchor).toBe("");
	});

	it("restores slack from a removed scroll container before adjusting a new one", async () => {
		const visualViewport = keyboardViewport(500);
		await render(DrawerKeyboardCase, {
			content: "body",
			initialFocus: false,
			body: html(`
				<div style="display: contents">
					<div data-testid="scroll1" style="overflow-y: auto; padding-bottom: 10px">
						<input data-testid="input1" type="text" />
					</div>
					<div data-testid="scroll2" style="overflow-y: auto">
						<input data-testid="input2" type="text" />
					</div>
				</div>
			`),
		});

		const scroll1 = page.getByTestId("scroll1").element();
		const scroll2 = page.getByTestId("scroll2").element();
		const input1 = page.getByTestId("input1").element();
		const input2 = page.getByTestId("input2").element();
		for (const scroll of [scroll1, scroll2]) {
			defineScrollSize(scroll, 200, 800);
			scroll.getBoundingClientRect = () => rectFrom(300, 700);
		}
		input1.getBoundingClientRect = () => rectFrom(620, 660);
		input2.getBoundingClientRect = () => rectFrom(620, 660);

		input1.focus();
		visualViewport.resize(500);
		await settle();
		await vi.waitFor(() =>
			expect(Number.parseFloat(scroll1.style.paddingBottom)).toBeGreaterThan(10),
		);

		Object.defineProperty(scroll1, "isConnected", { configurable: true, value: false });
		input2.focus();
		await settle();

		await vi.waitFor(() =>
			expect(Number.parseFloat(scroll2.style.paddingBottom)).toBeGreaterThan(0),
		);
		expect(scroll1.style.paddingBottom).toBe("10px");
		expect(scroll1.style.overflowAnchor).toBe("");
	});

	it("captures an initially focused input without attempting an unnecessary page restore", async () => {
		keyboardViewport(500);
		const scrollToSpy = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
		onTestFinished(() => scrollToSpy.mockRestore());

		await render(DrawerKeyboardCase, { content: "autofocus", modal: true, initialFocus: false });

		expect(page.getByTestId("input").element()).toHaveFocus();
		await vi.waitFor(() =>
			expect(
				page.getByTestId("viewport").element().style.getPropertyValue("--drawer-keyboard-inset"),
			).toBe("300px"),
		);
		expect(scrollToSpy).not.toHaveBeenCalled();
	});
});
