// The part contract for Progress's parts: Progress.Root alone, Progress.Indicator, Progress.Value
// and Progress.Label inside a Root. Their state is the root's status, which the value sets (100 is
// complete, 50 progressing).
import type { Component } from "svelte";

import type {
	ProgressIndicatorState,
	ProgressLabelState,
	ProgressRootState,
	ProgressValueState,
} from "#lib/components/progress/index.js";
import ProgressIndicator from "#lib/components/progress/progress-indicator.svelte";
import ProgressLabel from "#lib/components/progress/progress-label.svelte";
import ProgressRoot from "#lib/components/progress/progress-root.svelte";
import ProgressValue from "#lib/components/progress/progress-value.svelte";

import { describeConformance } from "../../conformance/conformance-part.js";
import type { ConformanceSetup } from "../../conformance/conformance-setup.js";
import ProgressWrapper from "./fixtures/progress-wrapper.svelte";

const WRAPPER = {
	url: new URL("./fixtures/progress-wrapper.svelte", import.meta.url).href,
	name: "default",
};

/** Where the server finds a part of Progress. */
function serverPart(file: string) {
	return {
		url: new URL(`../../../src/components/progress/${file}`, import.meta.url).href,
		name: "default",
	};
}

const COMPLETE = {
	attribute: "data-complete",
	on: { value: 100 },
	off: { value: 50 },
	isOn: (state: ProgressRootState) => state.status === "complete",
};

/** Only Progress.Label names the wrapper's root; the other parts leave the progress bar unnamed. */
const UNNAMED_ROOT = {
	disable: {
		"aria-progressbar-name": "the wrapper's Progress.Root has no label without Progress.Label",
	},
};

/** Progress.Root as the conformance suite sees it, named for the axe check. */
const rootSetup: ConformanceSetup<ProgressRootState> = {
	part: ProgressRoot as unknown as Component<Record<string, unknown>>,
	defaultTag: "div",
	server: { part: serverPart("progress-root.svelte") },
	state: COMPLETE,
	axe: { props: { "aria-label": "Progress" } },
};

const indicatorSetup: ConformanceSetup<ProgressIndicatorState> = {
	part: ProgressIndicator as Component<Record<string, unknown>>,
	wrapper: ProgressWrapper,
	defaultTag: "div",
	server: { part: serverPart("progress-indicator.svelte"), wrapper: WRAPPER },
	state: COMPLETE,
	axe: UNNAMED_ROOT,
};

const valueSetup: ConformanceSetup<ProgressValueState> = {
	part: ProgressValue as Component<Record<string, unknown>>,
	wrapper: ProgressWrapper,
	defaultTag: "span",
	server: { part: serverPart("progress-value.svelte"), wrapper: WRAPPER },
	state: COMPLETE,
	axe: UNNAMED_ROOT,
};

const labelSetup: ConformanceSetup<ProgressLabelState> = {
	part: ProgressLabel as Component<Record<string, unknown>>,
	wrapper: ProgressWrapper,
	defaultTag: "span",
	server: { part: serverPart("progress-label.svelte"), wrapper: WRAPPER },
	state: COMPLETE,
};

describeConformance("Progress.Root", () => rootSetup);
describeConformance("Progress.Indicator", () => indicatorSetup);
describeConformance("Progress.Value", () => valueSetup);
describeConformance("Progress.Label", () => labelSetup);
