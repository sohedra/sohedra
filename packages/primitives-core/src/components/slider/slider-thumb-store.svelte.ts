import { CollectionItem } from "../../foundation/collection/index.js";
import { LabelableControlId } from "../../foundation/form/index.js";
import type { PlatformTypes } from "../../foundation/kernel/index.js";
import { valueToPercent } from "../../foundation/number/index.js";
import type { SliderStore } from "./slider-store.svelte.js";
import type {
	SliderThumbFacts,
	SliderThumbState,
	SliderThumbStoreProps,
	SliderThumbStoreDeps,
} from "./slider-types.js";

/**
 * A Slider.Thumb's own `disabled`, its place among the thumbs, its input's id and its state. It is
 * also the token by which the thumb holds the field's focused state.
 */
export class SliderThumbStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => SliderThumbStoreProps;
	readonly #slider: SliderStore<T>;
	readonly #defaultInputId: string;

	// 2. Owned objects
	// Only a single thumb names the labelable's control (a Field's label points at it).
	readonly #controlId: LabelableControlId;
	/** The thumb's place among the slider's thumbs, in document order. */
	readonly entry: CollectionItem<T, SliderThumbFacts>;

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
	/**
	 * The thumb's index: the `index` prop, else its place, guessed from render order until it
	 * registers (the server and the first frame place a range's thumbs without `index`).
	 */
	readonly index: number = $derived.by(() =>
		this.range ? (this.#props().index ?? this.entry.index) : 0,
	);
	/** The thumb's value. */
	readonly value: number | undefined = $derived.by(() => this.#slider.values[this.index]);
	/** Where the value is in the slider's range, from `0` to `100`; `NaN` without a value. */
	readonly percent: number = $derived.by(() =>
		valueToPercent(this.value!, this.#slider.min, this.#slider.max),
	);
	/** The thumb's layer: the active thumb is on top, then the one used last in a range. */
	readonly zIndex: number | undefined = $derived.by(() => {
		if (this.#slider.active === this.index) {
			return this.range ? 2 : 1;
		}
		return this.range && this.#slider.lastUsedThumbIndex === this.index ? 1 : undefined;
	});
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
		this.entry = new CollectionItem<T, SliderThumbFacts>(
			() => ({ metadata: { inputId: this.inputId } }),
			{ collection: deps.slider.thumbs },
		);
	}

	// 5. Lifetime
	/** The thumb's control id in its labelable. Called once by Slider.Thumb. */
	connect(): void {
		this.#controlId.connect();
	}
}
