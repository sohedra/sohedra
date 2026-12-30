import { describe, expect, expectTypeOf, it } from "vitest";

import * as entry from "../../../src/components/alert-dialog/index.js";
import type { AlertDialogRootProps } from "../../../src/index.js";

describe("AlertDialog's exports", () => {
	it("have the parts in one namespace", () => {
		expect(Object.keys(entry.AlertDialog).sort()).toEqual([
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
		]);
	});

	it("type a root that can't be told to let the user around it", () => {
		expectTypeOf<AlertDialogRootProps>().not.toHaveProperty("modal");
		expectTypeOf<AlertDialogRootProps>().not.toHaveProperty("disablePointerDismissal");
	});
});
