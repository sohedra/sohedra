import { expect, it } from "@rstest/core";

import { UidRuns } from "../../src/shared/elements/uids.ts";

it("elements' ids are found by Lynx's number, however the two count up", () => {
	const elements: [id: number, uid: number][] = [
		[5, 90],
		[6, 91],
		// 7 is a text.
		[8, 93],
		// Lynx made something of its own.
		[9, 99],
		// A row made again.
		[5, 120],
		[6, 121],
	];
	const runs = new UidRuns();
	for (const [id, uid] of elements) {
		runs.add(id, uid);
	}
	const received = new UidRuns();
	received.addRuns(runs.numbers);

	expect(elements.map(([, uid]) => received.idOf(uid))).toEqual(elements.map(([id]) => id));
	expect([89, 94, 98, 100, 122].map((uid) => received.idOf(uid))).toEqual(
		Array.from({ length: 5 }),
	);
	expect(received.count).toBe(3);
});
