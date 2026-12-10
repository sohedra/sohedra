<!--
  @component
  An accessible label that is automatically associated with the combobox trigger. Renders a
  `<div>` element.
-->
<script lang="ts">
	import { error } from "@sohedra/primitives-core/foundation/kernel";
	import type { MouseEventHandler, PointerEventHandler } from "svelte/elements";

	import {
		attachRenderedId,
		closest,
		getElementByIdFrom,
		getTargetElement,
		isHTMLElement,
		Part,
	} from "../../foundation/kernel/index.js";
	import { comboboxLabelStateMapping } from "./combobox-attributes.js";
	import { ComboboxRootContext } from "./combobox-context.js";
	import type { ComboboxLabelProps } from "./combobox-types.js";

	// 1. Props
	let { ref = $bindable(null), ...props }: ComboboxLabelProps = $props();

	// The label's id is the combobox's: an `id` given anyway (untyped) is dropped.
	const { id: _id, ...rest } = $derived(props as typeof props & { id?: string });

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.Label");

	// 4. Own wiring
	const id = $derived(`${combobox.id}-label`);

	// A click focuses the trigger with a visible focus ring, as a native label does; it leaves
	// clicks on nested form controls alone and keeps a double click from selecting text.
	const onclick: MouseEventHandler<HTMLElement> = (event) => {
		if (closest(getTargetElement(event), "button,input,select,textarea")) {
			return;
		}
		if (!event.defaultPrevented && event.detail > 1) {
			event.preventDefault();
		}
		const trigger = combobox.elements.trigger as HTMLElement | null;
		const controlId =
			combobox.labelable.controlId ??
			trigger?.id ??
			(combobox.inputInsidePopup ? combobox.id : undefined);
		const control = controlId ? getElementByIdFrom(event.currentTarget, controlId) : null;
		if (isHTMLElement(control)) {
			control.focus({ focusVisible: true } as FocusOptions);
		}
	};
	const onpointerdown: PointerEventHandler<HTMLElement> = (event) => event.preventDefault();

	// The id the label renders with, claimed for the combobox and for its labelable (a Field's
	// controls name it too) while the label is in the document.
	const attachLabelId = attachRenderedId((renderedId) => {
		if (!renderedId) {
			return undefined;
		}
		const token = {};
		const releaseLabelable = combobox.labelable.labelClaim.claim(token, renderedId);
		const releaseCombobox = combobox.labelId.claim(token, renderedId);
		return () => {
			releaseLabelable();
			releaseCombobox();
		};
	});

	// Errors in development while an input outside the popup is the form control, which this
	// label doesn't name.
	$effect(() => {
		if (combobox.elements.input && !combobox.inputInsidePopup) {
			error(
				"<Combobox.Label> labels <Combobox.Trigger> only.",
				"When <Combobox.Input> is the form control, use a native <label> or <Field.Label> instead.",
			);
		}
	});
</script>

<Part
	tag="div"
	bind:ref
	state={combobox.field.state}
	attrs={comboboxLabelStateMapping}
	{id}
	{onclick}
	{onpointerdown}
	{@attach attachLabelId}
	user={rest}
/>
