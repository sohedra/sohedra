// The part contract of each Slider part; every part but the Root sits in a Root of its own.
import type { Component } from "svelte";

import { Slider } from "#lib/components/slider/index.js";
import type {
	SliderControlState,
	SliderIndicatorState,
	SliderLabelState,
	SliderRootState,
	SliderThumbState,
	SliderTrackState,
	SliderValueState,
} from "#lib/components/slider/slider-types.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import SliderRootWrapper from "./fixtures/slider-root-wrapper.svelte";

/** The slider entry, where the server finds each part. */
const SLIDER = new URL("../../../src/components/slider/index.ts", import.meta.url).href;

const ROOT_WRAPPER = {
	url: new URL("./fixtures/slider-root-wrapper.svelte", import.meta.url).href,
	name: "default",
};

/**
 * A part placed within a Root alone: within a Slider.Control, a click on the part would end on
 * the control, which captures the pointer on press.
 */
function inRoot<State>(
	name: string,
	defaultTag: string,
	extra: Partial<ConformanceSetup<State>> = {},
): ConformanceSetup<State> {
	return {
		part: Slider[name as keyof typeof Slider] as unknown as Component<Record<string, unknown>>,
		wrapper: SliderRootWrapper as Component<ConformanceWrapperProps>,
		defaultTag,
		server: { part: { url: SLIDER, name: `Slider.${name}` }, wrapper: ROOT_WRAPPER },
		...extra,
	};
}

const rootSetup: ConformanceSetup<SliderRootState> = {
	part: Slider.Root as unknown as Component<Record<string, unknown>>,
	props: { defaultValue: 50 },
	defaultTag: "div",
	server: { part: { url: SLIDER, name: "Slider.Root" } },
};

describeConformance("Slider.Root", () => rootSetup);

const controlSetup = inRoot<SliderControlState>("Control", "div");

describeConformance("Slider.Control", () => controlSetup);

const trackSetup = inRoot<SliderTrackState>("Track", "div");

describeConformance("Slider.Track", () => trackSetup);

const indicatorSetup = inRoot<SliderIndicatorState>("Indicator", "div");

describeConformance("Slider.Indicator", () => indicatorSetup);

/** The thumb gives its range input the ARIA props and the focus, blur and key handlers. */
const thumbSetup = inRoot<SliderThumbState>("Thumb", "div", {
	ariaOnInput: true,
	inputHandlers: ["focus", "blur", "keydown"],
	axe: { props: { "aria-label": "Volume" } },
});

describeConformance("Slider.Thumb", () => thumbSetup);

const valueSetup = inRoot<SliderValueState>("Value", "output");

describeConformance("Slider.Value", () => valueSetup);

const labelSetup = inRoot<SliderLabelState>("Label", "div");

describeConformance("Slider.Label", () => labelSetup);
