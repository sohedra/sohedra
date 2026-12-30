import type { KeyEvent, MouseEvent } from "@opentui/core";
import { describe, expect, expectTypeOf, it } from "vitest";

import * as alertEntry from "../../../src/components/alert-dialog/index.js";
import type { AlertDialogHandle } from "../../../src/components/alert-dialog/index.js";
import * as entry from "../../../src/components/dialog/index.js";
import type {
	Dialog,
	DialogHandle,
	DialogRootChangeEventDetails,
	DialogRootChangeEventReason,
} from "../../../src/components/dialog/index.js";

describe("Dialog exports", () => {
	it("types the details of a change in the Root namespace and flat", () => {
		expectTypeOf<Dialog.Root.ChangeEventReason>().toEqualTypeOf<DialogRootChangeEventReason>();
		expectTypeOf<Dialog.Root.ChangeEventDetails>().toEqualTypeOf<DialogRootChangeEventDetails>();
		expectTypeOf<DialogRootChangeEventDetails["event"]>().toEqualTypeOf<
			KeyEvent | MouseEvent | undefined
		>();
	});

	it("types a handle by its payload, a dialog's and an alert dialog's", () => {
		const handle = entry.Dialog.createHandle<string>();
		expectTypeOf(handle).toEqualTypeOf<DialogHandle<string>>();
		expect(handle).toBeInstanceOf(entry.Dialog.Handle);
		const alert = alertEntry.AlertDialog.createHandle<string>();
		expectTypeOf(alert).toEqualTypeOf<AlertDialogHandle<string>>();
		expect(alert).toBeInstanceOf(alertEntry.AlertDialog.Handle);
	});
});
