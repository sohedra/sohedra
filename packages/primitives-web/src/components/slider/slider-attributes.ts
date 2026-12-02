// Slider's styling hooks on the web: the data attributes its parts render, how state maps to them,
// and the markers and variables that place inset thumbs before and after hydration.
import { fieldValidityMapping } from "../../foundation/form/index.js";
import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import type { SliderRootState } from "./slider-types.js";

/** The data attributes every part of the slider renders (one set, as each part's export). */
const SLIDER_DATA_ATTRIBUTES = {
	/** Present while the user is dragging. */
	dragging: "data-dragging",
	/** Indicates the orientation of the slider. */
	orientation: "data-orientation",
	/** Present when the slider is disabled. */
	disabled: "data-disabled",
	/** Present when the slider is in a valid state (when wrapped in Field.Root). */
	valid: "data-valid",
	/** Present when the slider is in an invalid state (when wrapped in Field.Root). */
	invalid: "data-invalid",
	/** Present when the slider has been touched (when wrapped in Field.Root). */
	touched: "data-touched",
	/** Present when the slider's value has changed (when wrapped in Field.Root). */
	dirty: "data-dirty",
	/** Present when the slider is focused (when wrapped in Field.Root). */
	focused: "data-focused",
} as const;

/** The data attributes Slider.Root renders. */
export const SliderRootDataAttributes = SLIDER_DATA_ATTRIBUTES;
/** The data attributes Slider.Value renders. */
export const SliderValueDataAttributes = SLIDER_DATA_ATTRIBUTES;
/** The data attributes Slider.Control renders. */
export const SliderControlDataAttributes = SLIDER_DATA_ATTRIBUTES;
/** The data attributes Slider.Track renders. */
export const SliderTrackDataAttributes = SLIDER_DATA_ATTRIBUTES;
/** The data attributes Slider.Indicator renders. */
export const SliderIndicatorDataAttributes = SLIDER_DATA_ATTRIBUTES;
/** The data attributes Slider.Thumb renders. */
export const SliderThumbDataAttributes = {
	/** Indicates the index of the thumb in range sliders. */
	index: "data-index",
	...SLIDER_DATA_ATTRIBUTES,
	/** Present when the thumb or the slider is disabled. */
	disabled: "data-disabled",
} as const;

/** Marks the control whose inset thumbs the server's script places before hydration. */
export const SLIDER_CONTROL_ATTRIBUTE = "data-sohedra-slider-control";
/** Marks the indicator the server's script places before hydration. */
export const SLIDER_INDICATOR_ATTRIBUTE = "data-sohedra-slider-indicator";

/** The variables that place inset thumbs and the indicator, written inline on their elements. */
export const SLIDER_INSET_VARIABLES = {
	/** A thumb's center, as a percentage of the control. */
	position: "--position",
	/** The indicator's start, as a percentage of the control. */
	startPosition: "--start-position",
	/** The indicator's end, as a percentage of the control. */
	endPosition: "--end-position",
	/** The indicator's length, as a percentage of the control. */
	relativeSize: "--relative-size",
} as const;

/** Slider state → data attributes, for every part: the numbers stay out of the DOM. */
export const sliderStateMapping: StateAttributesMapping<SliderRootState> = {
	activeThumbIndex: () => null,
	max: () => null,
	min: () => null,
	minStepsBetweenValues: () => null,
	step: () => null,
	values: () => null,
	...fieldValidityMapping,
};
