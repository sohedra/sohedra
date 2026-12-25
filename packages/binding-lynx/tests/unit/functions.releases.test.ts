import { describe, expect, it } from "@rstest/core";

import { SentToMainThread } from "../../src/background/functions/background-function.ts";
import {
	jsonForMainThread,
	mainThreadRef,
} from "../../src/background/functions/main-thread-function.ts";
import {
	defineMainThreadFunction,
	ReceivedFunctions,
} from "../../src/main-thread/functions/main-thread-function.ts";
import { mainThreadFunction } from "../../src/shared/main-thread-function.ts";
import { WaitingCalls } from "../../src/shared/messages/waiting-calls.ts";
import { collected } from "../helpers/collected.ts";

/** The background's keeper, with the ids it asked the main thread to free. */
function keeper(): { readonly sent: SentToMainThread; readonly asked: number[] } {
	const asked: number[] = [];
	const sent = new SentToMainThread({ freeFunction: (id) => asked.push(id) });
	return { sent, asked };
}

/** The main thread's, with what it told the background is free. */
function onMainThread(): { readonly functions: ReceivedFunctions; readonly freed: number[][] } {
	const freed: number[][] = [];
	const functions = new ReceivedFunctions({
		calls: new WaitingCalls(),
		send: (message) => {
			if (message.t === "freed") {
				freed.push([...message.ids]);
			}
		},
	});
	return { functions, freed };
}

describe("A function the main thread's copy doesn't have", () => {
	it("is told of as it comes", () => {
		const { functions } = onMainThread();
		const json = JSON.stringify(mainThreadFunction("not there", () => ({}), "f"));
		expect(() => functions.read(json)).toThrow("reload the page");
	});
});

describe("What the threads keep for each other", () => {
	it("is a background function until the main thread answered as often as it was asked", async () => {
		const { sent, asked } = keeper();
		const own = mainThreadFunction(
			"f",
			() => ({}),
			"f",
			() => [() => () => "here"],
		);
		const { sent: given } = jsonForMainThread(own);
		const id = own.background[0]?.id ?? 0;
		const here = { ok: true, value: "here" };
		sent.hold(given);
		sent.letGo(given);
		sent.hold(given);
		sent.freed([id]);
		expect(await sent.call(id, "[]")).toEqual(here);

		sent.letGo(given);
		sent.hold(given);
		sent.letGo(given);
		expect(asked).toEqual([id, id, id]);
		sent.freed([id]);
		expect(await sent.call(id, "[]")).toEqual(here);

		sent.freed([id]);
		expect(await sent.call(id, "[]")).toMatchObject({ ok: false });
	});

	it("is a background function while any main-thread function has it", async () => {
		defineMainThreadFunction("kept", (_, background) => () => background);
		const { functions, freed } = onMainThread();
		const json = JSON.stringify(
			mainThreadFunction(
				"kept",
				() => ({}),
				"kept",
				() => [() => null],
			),
		).replace("[null]", "[7]");
		const kept = [functions.read(json)];
		functions.read(json);
		functions.background.free(7);
		await collected();
		expect(kept).toHaveLength(1);
		expect(freed).toEqual([]);

		kept.pop();
		await collected();
		expect(freed).toEqual([[7]]);
	});

	it("is told of in one message when several go at once", async () => {
		const { functions, freed } = onMainThread();
		functions.background.free(1);
		functions.background.free(2);
		await Promise.resolve();
		expect(freed).toEqual([[1, 2]]);
	});

	it("is nothing once the functions that had it went before the background asked", async () => {
		defineMainThreadFunction("gone", (_, background) => () => background);
		const { functions, freed } = onMainThread();
		const own = mainThreadFunction(
			"gone",
			() => ({}),
			"gone",
			() => [() => null],
		);
		functions.read(JSON.stringify(own).replace("[null]", "[8]"));
		await collected();
		expect(freed).toEqual([]);

		functions.background.free(8);
		await collected();
		expect(freed).toEqual([[8]]);
	});

	it("is a ref until the background has it no more", () => {
		const { functions } = onMainThread();
		const json = JSON.stringify(mainThreadRef(1));
		// Boundary: the JSON is of a ref.
		const read = (): { current: unknown } => functions.read(json) as { current: unknown };
		read().current = 2;
		expect(read().current).toBe(2);

		const id = Number(/-?\d+/.exec(json.replace("\uE000", ""))?.[0]);
		functions.refs.free(id);
		expect(read().current).toBe(1);
	});
});
