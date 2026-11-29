// The dialog entry's runtime contract: the Dialog namespace (parts, `createHandle`, `Handle`) and
// the data-attribute and CSS-variable groups, the same from the library's entry, and its handles.

import { describe, expect, it } from "vitest";

import * as alertDialogEntry from "#lib/components/alert-dialog/index.js";
import * as dialogEntry from "#lib/components/dialog/index.js";
import * as library from "#lib/index.js";

const PARTS = [
	"Backdrop",
	"Close",
	"Description",
	"Handle",
	"Popup",
	"Portal",
	"Root",
	"Title",
	"Trigger",
	"Viewport",
	"createHandle",
];

describe("Dialog exports", () => {
	it("gives the same Dialog from the library and the dialog entry", () => {
		expect(library.Dialog).toBe(dialogEntry.Dialog);
		expect(Object.keys(dialogEntry.Dialog).sort()).toEqual(PARTS);
		expect(Object.keys(dialogEntry).sort()).toEqual([
			"Dialog",
			"DialogBackdropDataAttributes",
			"DialogCloseDataAttributes",
			"DialogPopupCssVariables",
			"DialogPopupDataAttributes",
			"DialogTriggerDataAttributes",
			"DialogViewportDataAttributes",
		]);
	});

	it("creates handles", () => {
		const handle = dialogEntry.Dialog.createHandle();
		expect(handle).toBeInstanceOf(dialogEntry.Dialog.Handle);
		expect(handle.isOpen).toBe(false);
		const alertHandle = alertDialogEntry.AlertDialog.createHandle();
		expect(alertHandle).toBeInstanceOf(alertDialogEntry.AlertDialog.Handle);
		expect(alertHandle).toBeInstanceOf(dialogEntry.Dialog.Handle);
	});
});
