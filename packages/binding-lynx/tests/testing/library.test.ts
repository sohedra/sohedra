import { setFlagsFromString } from "node:v8";
import { runInNewContext } from "node:vm";

import { afterEach, describe, expect, it, vi } from "vitest";

import {
	cleanup,
	fireEvent,
	hostApp,
	render,
	screen,
	userEvent,
	within,
} from "../../src/testing/index.ts";
import Everything from "./fixtures/Everything.svelte";
import Fields from "./fixtures/Fields.svelte";
import Keys from "./fixtures/Keys.svelte";
import Mouse from "./fixtures/Mouse.svelte";
import Rows from "./fixtures/Rows.svelte";
import Search from "./fixtures/Search.svelte";
import Started from "./fixtures/Started.svelte";
import Traits from "./fixtures/Traits.svelte";
import Unreachable from "./fixtures/Unreachable.svelte";

/** Runs Node's own `gc`, which is there only once its flag is set. */
async function collectGarbage(): Promise<void> {
	setFlagsFromString("--expose-gc");
	// Boundary: the flag makes it a function of every new context.
	const collect = runInNewContext("gc") as () => void;
	// What a promise holds goes once the task that settled it is over.
	await new Promise((resolve) => setTimeout(resolve, 0));
	collect();
}

const said = (id: string): string => screen.getByTestId(id).text;

afterEach(() => {
	vi.useRealTimers();
});

describe("render", () => {
	it("gives the page props, contexts, the host's data and the phone", async () => {
		await render(Everything, {
			props: { label: "One" },
			context: new Map([["user", "Ada"]]),
			globalProps: { theme: "dark" },
			initData: { id: "7" },
			systemInfo: { platform: "iOS" },
		});
		expect(["label", "user", "theme", "data", "platform"].map(said)).toEqual([
			"One",
			"Ada",
			"dark",
			"7",
			"iOS",
		]);
	});

	it("runs the component on both threads", async () => {
		const log = vi.fn();
		await render(Started, { props: { log } });
		expect(log.mock.calls).toEqual([["started"], ["started"], ["mounted"]]);
	});

	it("leaves nothing of the last test's page", async () => {
		await render(Everything);
		expect(["label", "user", "theme", "data", "platform"].map(said)).toEqual([
			"none",
			"nobody",
			"light",
			"none",
			"Android",
		]);
	});

	it("changes props, and ends the page", async () => {
		const log = vi.fn();
		const page = await render(Everything, { props: { label: "One", log } });
		await page.rerender({ label: "Two" });
		expect(said("label")).toBe("Two");
		page.unmount();
		expect(log.mock.calls).toEqual([["unmounted"]]);
		expect(() => screen.getByText("Two")).toThrow("No page is rendered");
	});

	it("refuses a second page", async () => {
		await render(Everything);
		await expect(render(Everything)).rejects.toThrow("A page is rendered already");
	});

	it("says so when a test didn't wait for it, and leaves the next page alone", async () => {
		const late = render(Everything).then(null, String);
		cleanup();
		await render(Started, { props: { log: () => {} } });
		expect(await late).toContain("`await` every render");
		expect(screen.getByText("Started")).toBeOnTheScreen();
	});

	it("lets go of a page that ended", async () => {
		const pages: WeakRef<object>[] = [];
		for (let count = 0; count < 5; count++) {
			const props = { log: () => {} };
			pages.push(new WeakRef(props));
			await render(Started, { props });
			cleanup();
		}
		await collectGarbage();
		expect(pages.slice(0, 3).map((page) => page.deref())).toEqual([
			undefined,
			undefined,
			undefined,
		]);
	});

	it("works with fake timers", async () => {
		vi.useFakeTimers();
		await render(Everything);
		expect(screen.queryByText("Late")).toBeNull();
		vi.advanceTimersByTime(60);
		expect(await screen.findByText("Late")).toBeOnTheScreen();
	});
});

describe("screen", () => {
	it("finds by the role a list of traits starts with", async () => {
		await render(Traits);
		expect(screen.getByRole("button")).toHaveTextContent("Bold");
	});

	it("finds by role, label, text and test id", async () => {
		await render(Everything);
		expect(screen.getByRole("button", { name: "Add one" })).toHaveTextContent("+");
		expect(screen.getByRole("switch")).toHaveTextContent("Fade");
		expect(screen.getByLabelText("Name").tag).toBe("input");
		expect(screen.getByText(/^measure$/i)).toBeOnTheScreen();
		expect(screen.getAllByText("Remove")).toHaveLength(2);
		expect(within(screen.getByTestId("row-Bo")).getByText("Remove")).toBeOnTheScreen();
	});

	it("says what is on the screen when it finds none, or too many", async () => {
		await render(Everything);
		expect(() => screen.getByText("Nope")).toThrow(/No element has the Text "Nope"[^]*<text/);
		expect(() => screen.getByText("Remove")).toThrow('2 elements have the Text "Remove"');
		expect(screen.queryByText("Nope")).toBeNull();
	});

	it("leaves out what the user can't see", async () => {
		await render(Everything);
		expect(screen.queryByText("Hidden")).toBeNull();
	});

	it("tells an element that is gone or hidden from one on the screen", async () => {
		await render(Unreachable, { props: { log: () => {} } });
		const [gone, hidden] = ["gone", "hidden"].map((id) => screen.getByTestId(id));
		expect(gone).toBeOnTheScreen();
		expect(hidden).toBeOnTheScreen();
		await userEvent.tap(screen.getByTestId("change"));
		expect(gone).not.toBeOnTheScreen();
		expect(hidden).not.toBeOnTheScreen();
	});

	it("tells a row that was scrolled away from one on the screen", async () => {
		await render(Rows);
		const first = screen.getByText("row 0");
		await userEvent.scrollTo(screen.getByTestId("list"), { row: 12 });
		expect(first).not.toBeOnTheScreen();
		expect(screen.getByText("row 12")).toBeOnTheScreen();
	});

	it("waits for what comes later", async () => {
		await render(Everything);
		expect(screen.queryAllByText("Late")).toEqual([]);
		expect(await screen.findByText("Late")).toBeOnTheScreen();
		expect(await screen.findAllByText("Late")).toHaveLength(1);
	});

	it("gives up after a while, and says what is on the screen", async () => {
		await render(Started, { props: { log: () => {} } });
		await expect(screen.findByText("Never")).rejects.toThrow(/No element has[^]*Started/);
	});
});

describe("userEvent", () => {
	it("taps with a touch's events, and shows the change", async () => {
		const log = vi.fn();
		await render(Everything, { props: { log } });
		await userEvent.tap(screen.getByLabelText("Add one"));
		expect(log.mock.calls.flat()).toEqual(["touchstart", "touchend", "tap"]);
		expect(said("twice")).toBe("4");
	});

	it("presses long, without a tap", async () => {
		const log = vi.fn();
		await render(Everything, { props: { log } });
		await userEvent.longPress(screen.getByLabelText("Add one"));
		expect(log.mock.calls.flat()).toEqual(["touchstart", "longpress", "touchend"]);
	});

	it("refuses to touch what a user can't", async () => {
		const log = vi.fn();
		await render(Unreachable, { props: { log } });
		const [gone, hidden, off] = ["gone", "hidden", "off"].map((id) => screen.getByTestId(id));
		await userEvent.tap(screen.getByTestId("change"));
		await expect(userEvent.tap(gone!)).rejects.toThrow("The <view> isn't on the screen");
		await expect(userEvent.longPress(hidden!)).rejects.toThrow("The <view> isn't on the screen");
		await expect(userEvent.tap(off!)).rejects.toThrow("user-interaction-enabled");
		expect(log).not.toHaveBeenCalled();
	});

	it("types after what the app made of the text", async () => {
		await render(Fields);
		const phone = screen.getByTestId("phone");
		await userEvent.type(phone, "1234");
		expect(phone).toHaveTextContent("123-4");
	});

	it("types no more than a field takes", async () => {
		await render(Fields);
		const short = screen.getByTestId("short");
		await userEvent.type(short, "12345");
		expect(short).toHaveTextContent("123");
	});

	it("types and clears", async () => {
		const log = vi.fn();
		await render(Everything, { props: { log } });
		const field = screen.getByLabelText("Name");
		await userEvent.type(field, "Ada");
		expect(said("name")).toBe("Ada");
		await userEvent.clear(field);
		expect(said("name")).toBe("");
		expect(log.mock.calls.flat()).toEqual(["focus", "blur", "focus", "blur"]);
	});

	it("scrolls a list to a row", async () => {
		await render(Rows);
		const list = screen.getByTestId("list");
		expect(screen.getAllByText(/^row/)).toHaveLength(30);
		await userEvent.scrollTo(list, { row: 12 });
		expect(screen.queryByText("row 11")).toBeNull();
		expect(screen.getAllByText(/^row/).map(({ text }) => text)).toEqual(
			Array.from({ length: 10 }, (_, index) => `row ${12 + index}`),
		);
		await expect(userEvent.scrollTo(screen.getByText("row 12"), { row: 1 })).rejects.toThrow(
			"A <text> has no rows",
		);
	});

	it("runs a gesture's functions, with the touch in the element's middle", async () => {
		await render(Rows);
		const box = screen.getByTestId("box");
		await fireEvent.layout(box, { left: 10, top: 20, width: 100, height: 50 });
		await fireEvent.gesture(box, "pan", "onUpdate");
		expect(box).toHaveStyle({ left: "60px" });
		await fireEvent.gesture(box, "pan", "onUpdate", { pageX: 75 });
		expect(box).toHaveStyle({ left: "75px" });
		await expect(fireEvent.gesture(box, "tap", "onStart")).rejects.toThrow("has no tap gesture");
	});

	it("presses a key, which the elements around hear too", async () => {
		const log = vi.fn();
		await render(Keys, { props: { log } });
		await fireEvent(screen.getByTestId("first"), "keydown", { key: "Enter", shiftKey: true });
		expect(log.mock.calls.flat()).toEqual(["Enter true", "around Enter"]);
	});

	it("moves the mouse onto the element's middle and presses it, which those around hear too", async () => {
		const log = vi.fn();
		await render(Mouse, { props: { log } });
		const row = screen.getByTestId("row");
		await fireEvent.layout(row, { left: 10, top: 20, width: 100, height: 50 });
		await fireEvent(row, "mouseenter");
		await fireEvent(row, "mousedown");
		await fireEvent(row, "mouseup", { button: 2 });
		expect(log.mock.calls.flat()).toEqual([
			"row mouseenter 0 0 60 50",
			"row mousedown 1 1 60 50",
			"around mousedown 1 1 60 50",
			"row mouseup 2 0 60 50",
			"around mouseup 2 0 60 50",
		]);
	});

	it("gives a field the text that its event tells of", async () => {
		await render(Fields);
		const phone = screen.getByTestId("phone");
		await fireEvent(phone, "input", { value: "12" });
		expect(phone).toHaveTextContent("12");
	});

	it("puts a finger where the test says, and turns the wheel for those around too", async () => {
		const log = vi.fn();
		await render(Mouse, { props: { log } });
		const row = screen.getByTestId("row");
		await fireEvent.layout(row, { left: 10, top: 20, width: 100, height: 50 });
		await fireEvent(row, "touchmove");
		await fireEvent(row, "touchmove", { x: 300, y: 5 });
		await fireEvent(row, "touchmove", { x: 300, y: 5, clientY: 95 });
		await fireEvent(row, "wheel", { deltaY: 7 });
		expect(log.mock.calls.flat()).toEqual([
			"finger at 60 45, on the screen at 60 45",
			"finger at 300 5, on the screen at 300 5",
			"finger at 300 5, on the screen at 300 95",
			"row wheel 7 at 60",
			"around wheel 7 at 60",
		]);
	});

	it("runs a main-thread function", async () => {
		await render(Everything);
		const fade = screen.getByRole("switch");
		await userEvent.tap(fade);
		expect(fade).toHaveStyle({ opacity: "0.5" });
	});

	it("throws an error of the app's handler", async () => {
		await render(Everything);
		await expect(userEvent.tap(screen.getByText("Break"))).rejects.toThrow("The app's own");
	});
});

describe("An app's querySelectorAll", () => {
	const search = async (selector: string): Promise<string> => {
		await render(Search, { props: { selector } });
		await userEvent.tap(screen.getByTestId("search"));
		return said("found");
	};

	it("finds by more than one class or tag", async () => {
		expect(await search(".list > view.row text")).toBe("2");
	});

	it("says so for a selector that Lynx can't read", async () => {
		expect(await search(".row:first-child")).toContain("Lynx can't read the selector \".row:first");
	});
});

describe("The host app", () => {
	it("gives the page new data", async () => {
		await render(Everything, { initData: { id: "7" } });
		await hostApp.setInitData({ id: "8" });
		expect(said("data")).toBe("8");
	});

	it("sends events and new global props, and answers native methods", async () => {
		await render(Everything);
		await hostApp.sendEvent("moved", 1);
		expect(said("moved")).toContain("1");
		await hostApp.setGlobalProps({ theme: "dark" });
		expect(said("theme")).toBe("dark");
		hostApp.answer("boundingClientRect", () => ({ width: 42 }));
		await userEvent.tap(screen.getByText("Measure"));
		expect(said("measured")).toBe("42");
	});

	it("says which element a native method was called on", async () => {
		await render(Keys, { props: { log: () => {} } });
		const answer = vi.fn();
		hostApp.answer("setFocus", answer);
		const first = screen.getByTestId("first");
		await userEvent.tap(first);
		expect(answer.mock.calls).toEqual([[{ focus: true }, first]]);
	});

	it("reloads the page with new data", async () => {
		await render(Everything);
		await userEvent.tap(screen.getByLabelText("Add one"));
		await hostApp.reload({ id: "8" });
		expect([said("data"), said("twice")]).toEqual(["8", "2"]);
	});

	it("measures an element where a layout put it", async () => {
		await render(Everything);
		const box = { left: 0, top: 0, width: 33, height: 10 };
		await fireEvent.layout(screen.getByLabelText("Name"), box);
		await userEvent.tap(screen.getByText("Measure"));
		expect(said("measured")).toBe("33");
	});
});
