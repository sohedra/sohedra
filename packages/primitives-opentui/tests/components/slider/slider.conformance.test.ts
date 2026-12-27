// The part contract, on Slider's parts.
import { Slider } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";
import SliderWrapper from "./fixtures/slider-wrapper.svelte";

const state = {
	on: { disabled: true },
	isOn: ({ disabled }: { disabled: boolean }) => disabled,
};

describeConformance("Slider.Root", { part: Slider.Root, state });
describeConformance("Slider.Label", { part: Slider.Label, wrapper: SliderWrapper, state });
describeConformance("Slider.Value", {
	part: Slider.Value,
	isText: true,
	wrapper: SliderWrapper,
	state,
});
describeConformance("Slider.Control", { part: Slider.Control, wrapper: SliderWrapper, state });
describeConformance("Slider.Track", { part: Slider.Track, wrapper: SliderWrapper, state });
describeConformance("Slider.Indicator", {
	part: Slider.Indicator,
	wrapper: SliderWrapper,
	state,
});
describeConformance("Slider.Thumb", {
	part: Slider.Thumb,
	props: { width: 12 },
	wrapper: SliderWrapper,
	state,
});
