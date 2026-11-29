// The part contract for Meter's parts: Meter.Root alone, Meter.Indicator, Meter.Value and
// Meter.Label inside a Root. Their state is empty, so the suite runs its stateless cases.
import type { Component } from "svelte";

import type {
	MeterIndicatorState,
	MeterLabelState,
	MeterRootState,
	MeterValueState,
} from "#lib/components/meter/index.js";
import MeterIndicator from "#lib/components/meter/meter-indicator.svelte";
import MeterLabel from "#lib/components/meter/meter-label.svelte";
import MeterRoot from "#lib/components/meter/meter-root.svelte";
import MeterValue from "#lib/components/meter/meter-value.svelte";

import { describeConformance } from "../../conformance/conformance-part.js";
import type { ConformanceSetup } from "../../conformance/conformance-setup.js";
import MeterWrapper from "./fixtures/meter-wrapper.svelte";

const WRAPPER = {
	url: new URL("./fixtures/meter-wrapper.svelte", import.meta.url).href,
	name: "default",
};

/** Where the server finds a part of Meter. */
function serverPart(file: string) {
	return {
		url: new URL(`../../../src/components/meter/${file}`, import.meta.url).href,
		name: "default",
	};
}

/** Only Meter.Label names the wrapper's root; the other parts leave the meter unnamed. */
const UNNAMED_ROOT = {
	disable: { "aria-meter-name": "the wrapper's Meter.Root has no label without Meter.Label" },
};

/** Meter.Root as the conformance suite sees it: a value, and a name for the axe check. */
const rootSetup: ConformanceSetup<MeterRootState> = {
	part: MeterRoot as unknown as Component<Record<string, unknown>>,
	props: { value: 50 },
	defaultTag: "div",
	server: { part: serverPart("meter-root.svelte") },
	axe: { props: { "aria-label": "Meter" } },
};

const indicatorSetup: ConformanceSetup<MeterIndicatorState> = {
	part: MeterIndicator as Component<Record<string, unknown>>,
	wrapper: MeterWrapper,
	defaultTag: "div",
	server: { part: serverPart("meter-indicator.svelte"), wrapper: WRAPPER },
	axe: UNNAMED_ROOT,
};

const valueSetup: ConformanceSetup<MeterValueState> = {
	part: MeterValue as Component<Record<string, unknown>>,
	wrapper: MeterWrapper,
	defaultTag: "span",
	server: { part: serverPart("meter-value.svelte"), wrapper: WRAPPER },
	axe: UNNAMED_ROOT,
};

const labelSetup: ConformanceSetup<MeterLabelState> = {
	part: MeterLabel as Component<Record<string, unknown>>,
	wrapper: MeterWrapper,
	defaultTag: "span",
	server: { part: serverPart("meter-label.svelte"), wrapper: WRAPPER },
};

describeConformance("Meter.Root", () => rootSetup);
describeConformance("Meter.Indicator", () => indicatorSetup);
describeConformance("Meter.Value", () => valueSetup);
describeConformance("Meter.Label", () => labelSetup);
