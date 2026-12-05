// listPressOpen: what a press on a list popup's trigger asks for, given how the popup opened.
import { describe, expect, it } from "vitest";

import { listPressOpen } from "../../../src/foundation/list/index.js";

describe("listPressOpen", () => {
	it("opens a closed popup and toggles one opened by a press", () => {
		expect(listPressOpen(false, true, undefined, "mousedown")).toBe(true);
		expect(listPressOpen(true, false, "click", "mousedown")).toBe(true);
		expect(listPressOpen(true, true, "mousedown", "mousedown")).toBe(false);
	});

	it("keeps a key-opened popup open on mousedown but closes it on a click", () => {
		expect(listPressOpen(true, true, "keydown", "mousedown")).toBe(true);
		expect(listPressOpen(true, true, "keydown", "click")).toBe(false);
	});

	it("closes a popup with no open event, and keeps one a key-up or hover opened", () => {
		expect(listPressOpen(true, true, undefined, "mousedown")).toBe(false);
		expect(listPressOpen(true, true, "keyup", "click")).toBe(false);
		expect(listPressOpen(true, true, "keyup", "mousedown")).toBe(true);
		expect(listPressOpen(true, true, "mouseenter", "click")).toBe(true);
	});
});
