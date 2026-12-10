<!--
  @component
  An accessible label that is automatically associated with the select trigger. Renders a `<div>`
  element.
-->
<script lang="ts">
	import type { MouseEventHandler, PointerEventHandler } from "svelte/elements";

	import {
		attachRenderedId,
		closest,
		getElementByIdFrom,
		getTargetElement,
		isHTMLElement,
		Part,
	} from "../../foundation/kernel/index.js";
	import { selectLabelStateMapping } from "./select-attributes.js";
	import { SelectRootContext } from "./select-context.js";
	import type { SelectLabelProps } from "./select-types.js";

	// 1. Props
	let { ref = $bindable(null), ...props }: SelectLabelProps = $props();

	// The label's id is the select's: an `id` given anyway (untyped) is dropped.
	const { id: _id, ...rest } = $derived(props as typeof props & { id?: string });

	// 2. Store and context
	const select = SelectRootContext.get("Select.Label");

	// 4. Own wiring
	const id = $derived(`${select.id}-label`);

	// A click focuses the trigger with a visible focus ring, as a native label does; it leaves
	// clicks on nested form controls alone and keeps a double click from selecting text.
	const onclick: MouseEventHandler<HTMLElement> = (event) => {
		if (closest(getTargetElement(event), "button,input,select,textarea")) {
			return;
		}
		if (!event.defaultPrevented && event.detail > 1) {
			event.preventDefault();
		}
		const controlId =
			select.labelable.controlId ?? (select.triggerElement as HTMLElement | null)?.id ?? select.id;
		const control = getElementByIdFrom(event.currentTarget, controlId);
		if (isHTMLElement(control)) {
			control.focus({ focusVisible: true } as FocusOptions);
		}
	};
	const onpointerdown: PointerEventHandler<HTMLElement> = (event) => event.preventDefault();

	// The id the label renders with, claimed for the select and for its labelable (a Field's
	// controls name it too) while the label is in the document.
	const attachLabelId = attachRenderedId((renderedId) => {
		if (!renderedId) {
			return undefined;
		}
		const token = {};
		const releaseLabelable = select.labelable.labelClaim.claim(token, renderedId);
		const releaseSelect = select.labelId.claim(token, renderedId);
		return () => {
			releaseLabelable();
			releaseSelect();
		};
	});
</script>

<Part
	tag="div"
	bind:ref
	state={select.field.state}
	attrs={selectLabelStateMapping}
	{id}
	{onclick}
	{onpointerdown}
	{@attach attachLabelId}
	user={rest}
/>
