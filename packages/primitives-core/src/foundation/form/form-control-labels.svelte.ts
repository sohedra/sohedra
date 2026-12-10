/** What a control's labels read of the control, from its props function. */
export interface ControlLabelsProps {
	/** The control's own `aria-labelledby`. */
	readonly explicit: string | undefined;
	/** The id of a `Field.Label`, when the control is in a labelable. */
	readonly labelId: string | undefined;
	/** The control's own label text (web: `aria-label`). A non-blank one wins over associated labels. */
	readonly label: string | undefined;
	/** Whether to fall back to a native `<label>` associated with `sourceId`'s element. */
	readonly enableFallback: boolean;
	/** The id of the element native labels associate with (a hidden input). */
	readonly sourceId: string | undefined;
}

/**
 * A control's `aria-labelledby`: its own, its labelable's label, or a native `<label>` of its
 * hidden input. The platform finds that label: it reads `fallbackLabelId` (the id to give a label
 * that has none) and reports the label's id with `setFallback`. Until it has looked (on the
 * server, before hydration), the control names the element its native labels name.
 */
export class ControlLabels {
	readonly #props: () => ControlLabelsProps;

	/** The associated native label's id, found by the platform. */
	#fallback: string | undefined = $state();
	/** Whether the platform has looked for the associated native label. */
	#searched = $state(false);

	readonly #hasLabel = $derived.by(() => Boolean(this.#props().label?.trim()));

	/** The id for an associated label that has none, or `undefined` when no fallback is wanted. */
	readonly fallbackLabelId: string | undefined = $derived.by(() => {
		const props = this.#props();
		return props.explicit ||
			props.labelId ||
			this.#hasLabel ||
			!props.enableFallback ||
			!props.sourceId
			? undefined
			: `${props.sourceId}-label`;
	});

	/** The control's `aria-labelledby`. */
	readonly value: string | undefined = $derived.by(() => {
		const props = this.#props();
		return (
			props.explicit ??
			(this.#hasLabel ? undefined : props.labelId) ??
			(this.fallbackLabelId === undefined
				? undefined
				: this.#searched
					? this.#fallback
					: props.sourceId)
		);
	});

	/** Pure: reads no context. `props` is called inside the deriveds, so each value stays live. */
	constructor(props: () => ControlLabelsProps) {
		this.#props = props;
	}

	/** The platform found the associated native label's id (`undefined`: none, or none wanted). */
	setFallback = (id: string | undefined): void => {
		this.#fallback = id;
		this.#searched = true;
	};
}
