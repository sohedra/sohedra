// FocusLeave on a host that can't say where focus went (Lynx): the blur leaves the record
// unsettled, and the next focus arrives in a later task, inside or after the host's settle wait.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { FocusLeave } from "../../../src/foundation/kernel/index.js";
import { root } from "../../kit/kit-effects.svelte.js";
import {
	createFakePlatform,
	fakeElement,
	focusApp,
	leaveFocus,
	moveFocus,
} from "../../kit/kit-fake-platform.js";

function setup(settleWait?: number, follows?: () => boolean) {
	const platform = createFakePlatform({ focusDelivery: "now", settleWait });
	const group = fakeElement("group");
	const first = fakeElement("first", group);
	const second = fakeElement("second", group);
	const leave = new FocusLeave({
		focus: platform.focus.record,
		scheduler: platform.scheduler,
		inside: (focus) => focus.appFocused && focus.within(group),
		follows,
	});
	const destroy = root(() => leave.connect());
	flushSync();
	const left = vi.fn();
	// One host event: the record's write and the group's handler, then the task's microtasks.
	const task = (run: () => void) => {
		run();
		platform.scheduler.runMicrotasks();
		flushSync();
	};
	const wait = (ms: number) => {
		platform.scheduler.advance(ms);
		flushSync();
	};
	moveFocus(platform, first);
	return { platform, leave, first, second, left, task, wait, destroy };
}

describe("FocusLeave", () => {
	it("stays when the next element of the group takes focus a task later, within the settle wait", () => {
		const { platform, leave, second, left, task, wait } = setup(50);
		task(() => {
			leaveFocus(platform);
			leave.blurred(left);
		});
		wait(20);
		task(() => {
			moveFocus(platform, second);
			leave.entered();
		});
		wait(100);
		expect(left).not.toHaveBeenCalled();
	});

	it("waits for the record to settle when focus lands in the group without the group hearing it", () => {
		const { platform, leave, second, left, task, wait } = setup(50);
		task(() => {
			leaveFocus(platform);
			leave.blurred(left);
		});
		wait(20);
		expect(left).not.toHaveBeenCalled();
		task(() => moveFocus(platform, second));
		wait(100);
		expect(left).not.toHaveBeenCalled();
	});

	it("leaves once the settle wait passes with no focus", () => {
		const { platform, leave, left, task, wait } = setup(50);
		task(() => {
			leaveFocus(platform);
			leave.blurred(left);
		});
		wait(49);
		expect(left).not.toHaveBeenCalled();
		wait(1);
		expect(left).toHaveBeenCalledOnce();
	});

	it("leaves once settled, though no flush ran while the record was unsettled", () => {
		const { platform, leave, left } = setup(50);
		leaveFocus(platform);
		leave.blurred(left);
		platform.scheduler.advance(0);
		platform.scheduler.advance(50);
		flushSync();
		expect(left).toHaveBeenCalledOnce();
	});

	it("leaves when focus moved out, deciding a task after the blur", () => {
		const { platform, leave, left, task, wait } = setup();
		task(() => {
			moveFocus(platform, fakeElement("outside"));
			leave.blurred(left);
		});
		expect(left).not.toHaveBeenCalled();
		wait(0);
		expect(left).toHaveBeenCalledOnce();
	});

	it("leaves when the window's blur comes with the element's, though the element keeps focus", () => {
		const { platform, leave, first, left, task, wait } = setup();
		task(() => {
			moveFocus(platform, first);
			leave.blurred(left);
			focusApp(platform, false);
		});
		wait(0);
		expect(left).toHaveBeenCalledOnce();
	});

	it("leaves from something else in the group, whose blur nobody tells, only if it follows", () => {
		const isHeld = true;
		for (const [follows, times] of [
			[undefined, 0],
			[() => isHeld, 1],
			[() => !isHeld, 0],
		] as const) {
			const { platform, leave, second, left, task, wait } = setup(50, follows);
			task(() => {
				moveFocus(platform, second);
				leave.blurred(left);
			});
			wait(0);
			task(() => moveFocus(platform, fakeElement("outside")));
			wait(0);
			expect(left).toHaveBeenCalledTimes(times);
			task(() => moveFocus(platform, fakeElement("further")));
			wait(0);
			expect(left).toHaveBeenCalledTimes(times);
		}
	});

	it("waits for the next focus when what has it in the group is disabled or goes", () => {
		const { platform, leave, second, left, task, wait } = setup(50, () => true);
		task(() => {
			moveFocus(platform, second);
			leave.blurred(left);
		});
		wait(0);
		task(() => moveFocus(platform, null));
		wait(100);
		expect(left).not.toHaveBeenCalled();
		task(() => moveFocus(platform, fakeElement("outside")));
		wait(0);
		expect(left).toHaveBeenCalledOnce();
	});

	it("drops a pending decision when the group goes", () => {
		const { platform, leave, left, task, wait, destroy } = setup(50);
		task(() => {
			leaveFocus(platform);
			leave.blurred(left);
		});
		destroy();
		wait(100);
		expect(left).not.toHaveBeenCalled();
	});
});
