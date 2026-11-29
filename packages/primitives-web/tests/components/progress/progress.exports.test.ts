// What the package entry and the progress entry export for Progress, and its data attributes.
import { describe, expect, it } from "vitest";

import * as entry from "#lib/components/progress/index.js";
import * as library from "#lib/index.js";

const statusAttributes = {
	complete: "data-complete",
	indeterminate: "data-indeterminate",
	progressing: "data-progressing",
};

describe("exports", () => {
	it("gives the same Progress parts and data attributes from the library and the progress entry", () => {
		expect(library.Progress).toBe(entry.Progress);
		expect(library.ProgressRootDataAttributes).toBe(entry.ProgressRootDataAttributes);
		expect(Object.keys(entry).sort()).toEqual([
			"Progress",
			"ProgressIndicatorDataAttributes",
			"ProgressLabelDataAttributes",
			"ProgressRootDataAttributes",
			"ProgressTrackDataAttributes",
			"ProgressValueDataAttributes",
		]);
		expect(Object.keys(entry.Progress).sort()).toEqual([
			"Indicator",
			"Label",
			"Root",
			"Track",
			"Value",
		]);
	});

	it("exports the Progress data attributes", () => {
		expect(entry.ProgressRootDataAttributes).toEqual(statusAttributes);
		expect(entry.ProgressTrackDataAttributes).toEqual(statusAttributes);
		expect(entry.ProgressIndicatorDataAttributes).toEqual(statusAttributes);
		expect(entry.ProgressValueDataAttributes).toEqual(statusAttributes);
		expect(entry.ProgressLabelDataAttributes).toEqual(statusAttributes);
	});
});
