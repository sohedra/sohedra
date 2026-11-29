// Meter.Track: its part contract inside a Meter.Root (its only behaviour). It leaves the meter
// unnamed, so the axe check skips the meter's name.
import type { Component } from "svelte";

import type { MeterTrackState } from "#lib/components/meter/index.js";
import MeterTrack from "#lib/components/meter/meter-track.svelte";

import { describeConformance } from "../../conformance/conformance-part.js";
import type { ConformanceSetup } from "../../conformance/conformance-setup.js";
import MeterWrapper from "./fixtures/meter-wrapper.svelte";

const trackSetup: ConformanceSetup<MeterTrackState> = {
	part: MeterTrack as Component<Record<string, unknown>>,
	wrapper: MeterWrapper,
	defaultTag: "div",
	server: {
		part: {
			url: new URL("../../../src/components/meter/meter-track.svelte", import.meta.url).href,
			name: "default",
		},
		wrapper: {
			url: new URL("./fixtures/meter-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	axe: {
		disable: { "aria-meter-name": "the wrapper's Meter.Root has no label without Meter.Label" },
	},
};

describeConformance("Meter.Track", () => trackSetup);
