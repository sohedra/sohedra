// useAnimations: a wait ends soon when the update started no animation, else when the last one it
// started has finished; Lynx tells of a start before it answers for the element's box.
import type { LynxElement } from "@sohedra/svelte-lynx";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useAnimations } from "../../../src/foundation/presence/index.js";

type Listener = () => void;

/** An element whose box Lynx answers when the test says so, and a wait on its animations. */
function waiting() {
	const animations = useAnimations();
	const tell = animations.props as Record<string, Listener>;
	let answer: Listener = () => {};
	const element = { invoke: () => new Promise<void>((resolve) => (answer = resolve)) };
	const done = vi.fn();
	const cancel = animations.wait(element as unknown as LynxElement, done);
	return {
		tell,
		done,
		cancel,
		/** Lynx answers, and the frame after it runs. */
		async answered() {
			answer();
			await vi.advanceTimersByTimeAsync(20);
		},
	};
}

describe("useAnimations", () => {
	beforeEach(() => void vi.useFakeTimers());
	afterEach(() => void vi.useRealTimers());

	it("is done once Lynx answered, when nothing started", async () => {
		const { done, answered } = waiting();
		await vi.advanceTimersByTimeAsync(300);
		expect(done).not.toHaveBeenCalled();
		await answered();
		expect(done).toHaveBeenCalledOnce();
	});

	it("waits for every animation that started", async () => {
		const { tell, done, answered } = waiting();
		tell.ontransitionstart!();
		tell.onanimationstart!();
		await answered();
		tell.ontransitionend!();
		expect(done).not.toHaveBeenCalled();
		tell.onanimationend!();
		expect(done).toHaveBeenCalledOnce();
	});

	it("isn't done by the end of an animation it replaced", async () => {
		const { tell, done, answered } = waiting();
		tell.ontransitioncancel!();
		tell.ontransitionstart!();
		await answered();
		expect(done).not.toHaveBeenCalled();
		tell.ontransitionend!();
		expect(done).toHaveBeenCalledOnce();
	});

	it("is done in the end when an animation never ends", async () => {
		const { tell, done, answered } = waiting();
		tell.onanimationstart!();
		await answered();
		await vi.advanceTimersByTimeAsync(5000);
		expect(done).toHaveBeenCalledOnce();
	});

	it("is never done once canceled", async () => {
		const { done, cancel, answered } = waiting();
		cancel();
		await answered();
		await vi.advanceTimersByTimeAsync(6000);
		expect(done).not.toHaveBeenCalled();
	});
});
