// Progress.Track: its part contract inside a Progress.Root (its only behaviour), its state the
// root's status. It leaves the progress bar unnamed, so the axe check skips the bar's name.
import type { Component } from "svelte";

import type { ProgressTrackState } from "#lib/components/progress/index.js";
import ProgressTrack from "#lib/components/progress/progress-track.svelte";

import { describeConformance } from "../../conformance/conformance-part.js";
import type { ConformanceSetup } from "../../conformance/conformance-setup.js";
import ProgressWrapper from "./fixtures/progress-wrapper.svelte";

const trackSetup: ConformanceSetup<ProgressTrackState> = {
	part: ProgressTrack as Component<Record<string, unknown>>,
	wrapper: ProgressWrapper,
	defaultTag: "div",
	server: {
		part: {
			url: new URL("../../../src/components/progress/progress-track.svelte", import.meta.url).href,
			name: "default",
		},
		wrapper: {
			url: new URL("./fixtures/progress-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	state: {
		attribute: "data-complete",
		on: { value: 100 },
		off: { value: 50 },
		isOn: (state) => state.status === "complete",
	},
	axe: {
		disable: {
			"aria-progressbar-name": "the wrapper's Progress.Root has no label without Progress.Label",
		},
	},
};

describeConformance("Progress.Track", () => trackSetup);
