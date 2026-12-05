import type { PlatformTypes } from "../../foundation/kernel/index.js";
import type { SliderStore } from "./slider-store.svelte.js";
import type { SliderThumbState } from "./slider-types.js";

/** The Slider.Thumb props the store reads. */
export interface SliderThumbStoreProps {
	/** The `disabled` prop: the thumb is disabled with it or with its slider. */
	readonly disabled: boolean | undefined;
}

/** What a thumb is given once, when it is built. */
export interface SliderThumbStoreDeps<T extends PlatformTypes> {
	/** The slider the thumb belongs to. */
	readonly slider: SliderStore<T>;
}

/** A Slider.Thumb's own `disabled` and its state. */
export class SliderThumbStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => SliderThumbStoreProps;
	readonly #slider: SliderStore<T>;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** Whether the thumb ignores user interaction: its own `disabled`, or its slider's. */
	readonly disabled: boolean = $derived.by(
		() => (this.#props().disabled ?? false) || this.#slider.disabled,
	);
	/** The Thumb part's state: the slider's, with the thumb's own `disabled`. */
	readonly state: SliderThumbState = $derived.by(() => ({
		...this.#slider.state,
		disabled: this.disabled,
	}));

	/** Pure: reads no context. */
	constructor(props: () => SliderThumbStoreProps, deps: SliderThumbStoreDeps<T>) {
		this.#props = props;
		this.#slider = deps.slider;
	}
}
