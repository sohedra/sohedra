// PopupHandle: the warning for roots attached at once, the newest attached store winning a trigger
// id, and each popup's handle naming itself in its warnings while no root is attached.
import { afterEach, describe, expect, it, type Mock, vi } from "vitest";

import { createAlertDialogHandle } from "../../../src/components/alert-dialog/index.js";
import { createDialogHandle } from "../../../src/components/dialog/index.js";
import { createMenuHandle } from "../../../src/components/menu/index.js";
import { createPopoverHandle } from "../../../src/components/popover/index.js";
import { createPreviewCardHandle } from "../../../src/components/preview-card/index.js";
import { createTooltipHandle } from "../../../src/components/tooltip/index.js";
import { HANDLE_ATTACH, PopupHandle } from "../../../src/foundation/popup/index.js";
import type { HandleAttachableStore } from "../../../src/foundation/popup/popup-handle.svelte.js";
import { PopupTriggerMap } from "../../../src/foundation/popup/popup-trigger-map.js";
import { createFakePlatform, type FakeScheduler } from "../../kit/kit-fake-platform.js";
import { element } from "../../kit/kit-stand-ins.js";

type OpenImperatively = HandleAttachableStore["popup"]["openImperatively"];

/** What a handle reads of a Root's store, on `scheduler`, with a spy for its imperative open. */
interface FakeStore {
	readonly popup: FakeStore;
	readonly imperativeEvent: () => unknown;
	readonly triggers: PopupTriggerMap;
	readonly open: boolean;
	readonly platform: { readonly scheduler: FakeScheduler };
	openImperatively: Mock<OpenImperatively>;
}

const imperativeEvent = () => ({ type: "sohedra" });

function createStore(scheduler: FakeScheduler): FakeStore {
	const store: FakeStore = {
		get popup() {
			return store;
		},
		imperativeEvent,
		triggers: new PopupTriggerMap(),
		open: false,
		platform: { scheduler },
		openImperatively: vi.fn<OpenImperatively>(),
	};
	return store;
}

/** A handle of a kind named `Test`, with its fallback store in view. */
class TestHandle extends PopupHandle<FakeStore> {
	readonly fallback: FakeStore;

	constructor(scheduler: FakeScheduler) {
		const fallback = createStore(scheduler);
		super({ fallback, name: "Test" });
		this.fallback = fallback;
	}

	open(triggerId: string): void {
		this.openByTrigger(triggerId);
	}
}

function registerTrigger(store: FakeStore, id: string): Element {
	const trigger = element(id);
	store.triggers.add(id, trigger);
	return trigger;
}

function countWarnings(consoleWarn: { mock: { calls: unknown[][] } }, text: string): number {
	return consoleWarn.mock.calls.filter(
		([message]) => typeof message === "string" && message.includes(text),
	).length;
}

afterEach(() => {
	vi.restoreAllMocks();
});

describe("PopupHandle", () => {
	describe("roots attached at once", () => {
		const OVERLAP_WARNING =
			"Sohedra: A handle is attached to more than one mounted root at the same time. " +
			"The most recently mounted root takes over and the previous one stops being controlled by the handle. " +
			"A handle should be used by a single root that stays mounted for the lifetime of the handle.";

		it("warns when more than one root is still attached a frame later", () => {
			const scheduler = createFakePlatform().scheduler;
			const consoleWarn = vi.spyOn(console, "warn").mockImplementation(() => {});
			const handle = new TestHandle(scheduler);

			handle[HANDLE_ATTACH](createStore(scheduler));
			handle[HANDLE_ATTACH](createStore(scheduler));
			// The check waits a frame, so a transient overlap does not warn at once.
			expect(consoleWarn).not.toHaveBeenCalled();

			scheduler.runFrames();
			expect(consoleWarn).toHaveBeenCalledTimes(1);
			expect(consoleWarn).toHaveBeenCalledWith(OVERLAP_WARNING);
		});
	});

	describe("open", () => {
		it("prefers the newest attached store when several register the same id", () => {
			const scheduler = createFakePlatform().scheduler;
			const handle = new TestHandle(scheduler);
			const previousStore = createStore(scheduler);
			const activeStore = createStore(scheduler);
			handle[HANDLE_ATTACH](previousStore);
			handle[HANDLE_ATTACH](activeStore);
			registerTrigger(handle.fallback, "trigger");
			registerTrigger(previousStore, "trigger");
			const activeTrigger = registerTrigger(activeStore, "trigger");

			handle.open("trigger");

			expect(activeStore.openImperatively).toHaveBeenCalledTimes(1);
			const [, , trigger] = activeStore.openImperatively.mock.calls[0];
			expect(trigger).toBe(activeTrigger);
		});
	});

	describe("a popup's own handle", () => {
		it.each([
			{
				component: "AlertDialog",
				warningName: "Dialog",
				createHandle: createAlertDialogHandle,
			},
			{
				component: "Dialog",
				warningName: "Dialog",
				createHandle: createDialogHandle,
			},
			{
				component: "Menu",
				warningName: "Menu",
				createHandle: createMenuHandle,
			},
			{
				component: "Popover",
				warningName: "Popover",
				createHandle: createPopoverHandle,
			},
			{
				component: "PreviewCard",
				warningName: "PreviewCard",
				createHandle: createPreviewCardHandle,
			},
			{
				component: "Tooltip",
				warningName: "Tooltip",
				createHandle: createTooltipHandle,
			},
		])(
			"$component handle is closed and names itself in warnings while no root is attached",
			({ warningName, createHandle }) => {
				const consoleWarn = vi.spyOn(console, "warn").mockImplementation(() => {});
				const handle = createHandle();

				handle.open("trigger");
				handle.close();

				expect(handle.isOpen).toBe(false);
				expect(countWarnings(consoleWarn, `${warningName}Handle.open() was called while`)).toBe(1);
				expect(countWarnings(consoleWarn, `${warningName}Handle.close() was called while`)).toBe(1);
			},
		);
	});
});
