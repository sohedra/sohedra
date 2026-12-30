// Slider's styling hooks on Lynx: the classes its parts render, and how state maps to them.
import { fieldValidityMapping } from "../../foundation/form/index.js";
import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import type { SliderRootState } from "./slider-types.js";

/** The classes every part of the slider renders (one set, as each part's export). */
const SLIDER_CLASSES = {
	/** Present while the user is dragging. */
	dragging: "ui-dragging",
	/** Followed by the orientation of the slider: `ui-orientation-vertical`. */
	orientation: "ui-orientation",
	/** Present when the slider is disabled. */
	disabled: "ui-disabled",
	/** Present when the slider is in a valid state (when wrapped in Field.Root). */
	valid: "ui-valid",
	/** Present when the slider is in an invalid state (when wrapped in Field.Root). */
	invalid: "ui-invalid",
	/** Present when the slider has been touched (when wrapped in Field.Root). */
	touched: "ui-touched",
	/** Present when the slider's value has changed (when wrapped in Field.Root). */
	dirty: "ui-dirty",
	/** Present when the slider is focused (when wrapped in Field.Root). */
	focused: "ui-focused",
} as const;

/** The classes Slider.Root renders. */
export const SliderRootClasses = SLIDER_CLASSES;
/** The classes Slider.Value renders. */
export const SliderValueClasses = SLIDER_CLASSES;
/** The classes Slider.Control renders. */
export const SliderControlClasses = SLIDER_CLASSES;
/** The classes Slider.Track renders. */
export const SliderTrackClasses = SLIDER_CLASSES;
/** The classes Slider.Indicator renders. */
export const SliderIndicatorClasses = SLIDER_CLASSES;
/** The classes Slider.Thumb renders. */
export const SliderThumbClasses = {
	...SLIDER_CLASSES,
	/** Present when the thumb or the slider is disabled. */
	disabled: "ui-disabled",
} as const;

/** Slider state → classes, for every part: the numbers aren't rendered. */
export const sliderStateMapping: StateAttributesMapping<SliderRootState> = {
	activeThumbIndex: () => null,
	max: () => null,
	min: () => null,
	minStepsBetweenValues: () => null,
	step: () => null,
	values: () => null,
	...fieldValidityMapping,
};
