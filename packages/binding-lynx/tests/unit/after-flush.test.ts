import { expect, it } from "@rstest/core";

import { AfterFlushQueues } from "../../src/main-thread/after-flush.ts";

type Order = "first to last" | "last to first";

it.each<[Order, Order]>([
	["first to last", "first to last"],
	["first to last", "last to first"],
	["last to first", "first to last"],
	["last to first", "last to first"],
])(
	"what waits for two flushes' layout runs in order when Lynx calls a frame's callbacks %s, then %s",
	(first, second) => {
		let frame: (() => void)[] = [];
		const runFrame = (order: Order): void => {
			const callbacks = order === "first to last" ? frame : frame.reverse();
			frame = [];
			for (const callback of callbacks) {
				callback();
			}
		};
		const queues = new AfterFlushQueues(
			{ requestAnimationFrame: (callback) => frame.push(callback) },
			() => {},
		);
		const ran: string[] = [];
		queues.afterLayout(() => ran.push("setValue"));
		queues.flushed();
		queues.afterLayout(() => ran.push("focus"));
		queues.flushed();

		runFrame(first);
		expect(ran).toEqual([]);
		runFrame(second);
		expect(ran).toEqual(["setValue", "focus"]);
	},
);
