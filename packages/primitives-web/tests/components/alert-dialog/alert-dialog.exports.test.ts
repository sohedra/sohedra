// The alert-dialog entry's runtime contract: the AlertDialog namespace, the same from the library's
// entry, with Dialog's parts but its own Root.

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

describe("AlertDialog exports", () => {
	it("gives the same AlertDialog from the library and the alert-dialog entry", () => {
		expect(library.AlertDialog).toBe(alertDialogEntry.AlertDialog);
		expect(Object.keys(alertDialogEntry.AlertDialog).sort()).toEqual(PARTS);
		expect(Object.keys(alertDialogEntry).sort()).toEqual([
			"AlertDialog",
			"AlertDialogBackdropDataAttributes",
			"AlertDialogCloseDataAttributes",
			"AlertDialogPopupCssVariables",
			"AlertDialogPopupDataAttributes",
			"AlertDialogTriggerDataAttributes",
			"AlertDialogViewportDataAttributes",
		]);
	});

	it("shares Dialog's parts with AlertDialog, except the Root", () => {
		const { Dialog } = dialogEntry;
		const { AlertDialog } = alertDialogEntry;
		for (const part of [
			"Backdrop",
			"Close",
			"Description",
			"Popup",
			"Portal",
			"Title",
			"Trigger",
			"Viewport",
		] as const) {
			expect(AlertDialog[part]).toBe(Dialog[part]);
		}
		expect(AlertDialog.Root).not.toBe(Dialog.Root);
	});
});
