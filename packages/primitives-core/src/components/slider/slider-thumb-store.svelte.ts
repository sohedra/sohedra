import { LabelableControlId } from "../../foundation/form/index.js";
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
	/** The input's id in a range slider, and outside a labelable. */
	readonly defaultInputId: string;
}

/** A Slider.Thumb's own `disabled`, its input's id and its state. */
export class SliderThumbStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => SliderThumbStoreProps;
	readonly #slider: SliderStore<T>;
	readonly #defaultInputId: string;

	// 2. Owned objects
	// Only a single thumb names the labelable's control (a Field's label points at it).
	readonly #controlId: LabelableControlId;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** Whether the thumb ignores user interaction: its own `disabled`, or its slider's. */
	readonly disabled: boolean = $derived.by(
		() => (this.#props().disabled ?? false) || this.#slider.disabled,
	);
	/** Whether the slider has more than one thumb. */
	readonly range: boolean = $derived.by(() => this.#slider.values.length > 1);
	/** The thumb's input's id: the labelable's control id for a single thumb. */
	readonly inputId: string = $derived.by(() =>
		this.range ? this.#defaultInputId : this.#controlId.value,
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
		this.#defaultInputId = deps.defaultInputId;
		this.#controlId = new LabelableControlId(() => ({ id: undefined }), {
			labelable: deps.slider.labelable,
			defaultId: deps.defaultInputId,
		});
	}

	// 5. Lifetime
	/** The thumb's control id in its labelable. Called once by Slider.Thumb. */
	connect(): void {
		this.#controlId.connect();
	}
}
