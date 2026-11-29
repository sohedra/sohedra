// Dialog's rules as tables of facts and outcomes: modality per variant, pointer dismissal, which
// press dismisses, whether an outside press closes the dialog, and the trigger a close takes.
import { describe, expect, it } from "vitest";

import {
	dialogCloseTakesActiveTrigger,
	dialogModal,
	dialogOutsidePress,
	dialogPointerDismissalDisabled,
	DIALOG_NAMES,
	dismissesOnOutsidePress,
	type DialogPressContext,
} from "../../../src/components/dialog/index.js";

/** A main-button press outside a dialog without a backdrop. */
const PRESS = { primary: true, hasBackdrop: false, onOwnBackdrop: false };

/** An open, topmost modal dialog that a pointer may dismiss. */
const DIALOG: DialogPressContext = {
	suspended: false,
	topmost: true,
	disablePointerDismissal: false,
	modal: true,
};

describe("dialogModal", () => {
	it.each([
		["dialog", undefined, true],
		["dialog", false, false],
		["dialog", "trap-focus", "trap-focus"],
		["drawer", undefined, true],
		["drawer", false, false],
		["alert-dialog", false, true],
		["alert-dialog", "trap-focus", true],
	] as const)("a %s with modal=%s is modal: %s", (variant, modal, expected) => {
		expect(dialogModal(variant, modal)).toBe(expected);
	});
});

describe("dialogPointerDismissalDisabled", () => {
	it.each([
		["dialog", undefined, false],
		["dialog", true, true],
		["drawer", undefined, false],
		["alert-dialog", undefined, true],
		["alert-dialog", false, true],
	] as const)(
		"a %s with disablePointerDismissal=%s keeps outside presses out: %s",
		(variant, disabled, expected) => {
			expect(dialogPointerDismissalDisabled(variant, disabled)).toBe(expected);
		},
	);
});

describe("dialogOutsidePress", () => {
	it("dismisses on the click when there is a backdrop, whatever the modality", () => {
		expect(dialogOutsidePress(true, true)).toBe("intentional");
		expect(dialogOutsidePress(true, false)).toBe("intentional");
		expect(dialogOutsidePress(true, "trap-focus")).toBe("intentional");
	});

	it("dismisses on the mouse click and the touch start without a backdrop", () => {
		expect(dialogOutsidePress(false, true)).toEqual({ mouse: "intentional", touch: "sloppy" });
		expect(dialogOutsidePress(false, false)).toEqual({ mouse: "intentional", touch: "sloppy" });
	});

	it("dismisses on the mouse press start when it only traps focus", () => {
		expect(dialogOutsidePress(false, "trap-focus")).toEqual({ mouse: "sloppy", touch: "sloppy" });
	});
});

describe("dismissesOnOutsidePress", () => {
	it("closes the topmost dialog on a main-button press", () => {
		expect(dismissesOnOutsidePress(PRESS, DIALOG)).toBe(true);
	});

	it("keeps a dialog with an open nested dialog open: only the topmost one closes", () => {
		expect(dismissesOnOutsidePress(PRESS, { ...DIALOG, topmost: false })).toBe(false);
	});

	it.each([
		["a press with another button", { ...PRESS, primary: false }, DIALOG],
		["suspended outside presses", PRESS, { ...DIALOG, suspended: true }],
		["disabled pointer dismissal", PRESS, { ...DIALOG, disablePointerDismissal: true }],
	])("keeps the dialog open with %s", (_, press, dialog) => {
		expect(dismissesOnOutsidePress(press, dialog)).toBe(false);
	});

	it("closes a modal dialog with a backdrop only on a press on its own backdrop", () => {
		const onBackdrop = { ...PRESS, hasBackdrop: true };
		expect(dismissesOnOutsidePress(onBackdrop, DIALOG)).toBe(false);
		expect(dismissesOnOutsidePress({ ...onBackdrop, onOwnBackdrop: true }, DIALOG)).toBe(true);
		expect(dismissesOnOutsidePress(onBackdrop, { ...DIALOG, modal: "trap-focus" })).toBe(false);
	});

	it("closes a non-modal dialog on any outside press, backdrop or not", () => {
		const onBackdrop = { ...PRESS, hasBackdrop: true };
		expect(dismissesOnOutsidePress(onBackdrop, { ...DIALOG, modal: false })).toBe(true);
	});
});

describe("dialogCloseTakesActiveTrigger", () => {
	it.each([
		[false, false, "t", true],
		[false, true, "t", false],
		[false, false, null, false],
		[true, false, "t", false],
	] as const)(
		"open=%s with a trigger=%s and active trigger %s takes it: %s",
		(next, hasTrigger, activeTriggerId, expected) => {
			expect(dialogCloseTakesActiveTrigger(next, hasTrigger, activeTriggerId)).toBe(expected);
		},
	);
});

describe("DIALOG_NAMES", () => {
	it("names each variant as its component", () => {
		expect(DIALOG_NAMES).toEqual({
			dialog: "Dialog",
			"alert-dialog": "AlertDialog",
			drawer: "Drawer",
		});
	});
});
