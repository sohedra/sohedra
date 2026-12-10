// PreviewCard's entry: the same namespace as the library's, its parts and data attributes, and
// the handle it creates.
import { describe, expect, it } from "vitest";

import * as entry from "#lib/components/preview-card/index.js";
import * as library from "#lib/index.js";

describe("PreviewCard exports", () => {
	it("gives the same PreviewCard from the library and the preview-card entry", () => {
		expect(library.PreviewCard).toBe(entry.PreviewCard);
		expect(Object.keys(entry.PreviewCard).sort()).toEqual([
			"Arrow",
			"Backdrop",
			"Handle",
			"Popup",
			"Portal",
			"Positioner",
			"Root",
			"Trigger",
			"Viewport",
			"createHandle",
		]);
		expect(Object.keys(entry).sort()).toEqual([
			"PreviewCard",
			"PreviewCardArrowDataAttributes",
			"PreviewCardBackdropDataAttributes",
			"PreviewCardPopupDataAttributes",
			"PreviewCardPositionerCssVariables",
			"PreviewCardPositionerDataAttributes",
			"PreviewCardTriggerDataAttributes",
			"PreviewCardViewportCssVariables",
			"PreviewCardViewportDataAttributes",
		]);
	});

	it("creates handles", () => {
		const handle = entry.PreviewCard.createHandle();
		expect(handle).toBeInstanceOf(entry.PreviewCard.Handle);
		expect(handle.isOpen).toBe(false);
	});
});
