// The open record's request facts: the open value the last request asked for, a change the app
// made alone (which drops the request and a press popup's instant type), and the open session a
// late `preventUnmountOnClose()` belongs to.
import { describe, expect, it } from "vitest";

import type { PlatformTypes } from "../../../src/foundation/kernel/index.js";
import type { PopupBehavior } from "../../../src/foundation/popup/index.js";
import { PopupOpenRecord } from "../../../src/foundation/popup/popup-open-record.svelte.js";

function setup(heardOpen = false, instantType?: PopupBehavior["instantType"]) {
	return new PopupOpenRecord<PlatformTypes>({ heardOpen, openMethod: undefined, instantType });
}

const close = { open: false, reason: "escape-key", preventUnmount: false };
const open = { open: true, reason: "trigger-press", preventUnmount: false };

describe("PopupOpenRecord", () => {
	describe("requested", () => {
		it("starts as the open value the popup starts with", () => {
			expect(setup(true).requested).toBe(true);
			expect(setup(false).requested).toBe(false);
		});

		it("follows each accepted request, applied or not", () => {
			const record = setup();
			record.accept(open);
			expect(record.requested).toBe(true);
			record.accept(close);
			expect(record.requested).toBe(false);
		});

		it("is dropped when the app changes `open` to another value", () => {
			const record = setup();
			record.accept(open);

			record.follow(false);

			expect(record.requested).toBe(false);
		});
	});

	describe("follow", () => {
		it("keeps the instant type of a request the app applies", () => {
			const record = setup();
			record.accept(open);
			record.hear(true);
			record.setInstant("click");

			record.follow(true);

			expect(record.instant).toBe("click");
		});

		it("drops the instant type when the app closes the popup itself", () => {
			const record = setup(true);
			record.setInstant("click");

			record.follow(false);

			expect(record.instant).toBeUndefined();
		});

		it("keeps a hover popup's instant type when the app closes it itself", () => {
			const record = setup(true, "hover");
			record.setInstant("focus");

			record.follow(false);

			expect(record.instant).toBe("focus");
		});
	});

	describe("preventUnmountFrom", () => {
		it("applies for the current open session", () => {
			const record = setup(true);
			const session = record.session;

			record.preventUnmountFrom(session);

			expect(record.preventsUnmount).toBe(true);
		});

		it("is ignored once the popup opened again", () => {
			const record = setup(true);
			const session = record.session;
			record.hear(false);
			record.hear(true);

			record.preventUnmountFrom(session);

			expect(record.preventsUnmount).toBe(false);
		});

		it("keeps the session through an opening the popup didn't apply", () => {
			const record = setup(false);
			const session = record.session;
			record.accept(open);
			record.hear(false);

			expect(record.session).toBe(session);
		});
	});
});
