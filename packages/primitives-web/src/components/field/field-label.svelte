<!--
  @component
  An accessible label that is automatically associated with the field control. Renders a
  `<label>` element.
-->
<script lang="ts">
	import { fieldItemPartState, labelFocusTargetId } from "@sohedra/primitives-core/field";
	import { error, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { DEV } from "esm-env";
	import { untrack } from "svelte";
	import type { Attachment } from "svelte/attachments";
	import type { MouseEventHandler, PointerEventHandler } from "svelte/elements";

	import {
		FieldItemContext,
		FieldRootContext,
		LabelableContext,
		NULL_FIELD_ITEM,
		NULL_LABELABLE,
	} from "../../foundation/form/index.js";
	import {
		closest,
		getElementByIdFrom,
		getTarget,
		isHTMLElement,
		Part,
		useClaimedId,
	} from "../../foundation/kernel/index.js";
	import { fieldStateMapping } from "./field-attributes.js";
	import type { FieldLabelProps } from "./field-types.js";

	// 1. Props
	let { id, nativeLabel = true, ref = $bindable(null), ...rest }: FieldLabelProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const field = FieldRootContext.get("Field.Label");
	const item = FieldItemContext.getOr(NULL_FIELD_ITEM);
	const labelable = LabelableContext.getOr(NULL_LABELABLE);

	// 3. Shared behaviours
	// The control's `aria-labelledby` names this id while the element is in the document: claimed
	// in effect timing, so the attribute appears after hydration, and not while the part is still
	// loading inside a pending boundary.
	const claimed = useClaimedId({ claim: labelable.registerLabelId }, () => ({ id }), {
		defaultId: sohedraId(uid),
	});

	// 4. Own wiring
	// Leaves clicks on nested form controls alone and keeps a double click from selecting text. A
	// non-native label focuses its control itself, with a visible focus ring, as a native one does.
	const onlabelpress: MouseEventHandler<HTMLLabelElement> = (event) => {
		if (closest(getTarget(event) as Node | null, "button,input,select,textarea")) {
			return;
		}
		if (!event.defaultPrevented && event.detail > 1) {
			event.preventDefault();
		}
		const controlId = labelFocusTargetId(nativeLabel, labelable.controlId);
		if (controlId === null) {
			return;
		}
		const control = getElementByIdFrom(event.currentTarget, controlId);
		if (isHTMLElement(control)) {
			control.focus({ focusVisible: true } as FocusOptions);
		}
	};
	const onpointerdown: PointerEventHandler<HTMLLabelElement> = (event) => event.preventDefault();

	// Development only: the rendered element must match `nativeLabel`.
	const attachTagCheck: Attachment<HTMLElement> = (element) => {
		if (!DEV) {
			return;
		}
		const isLabelTag = element.tagName === "LABEL";
		if (untrack(() => nativeLabel)) {
			if (!isLabelTag) {
				error(
					"<Field.Label> expected a <label> element because the `nativeLabel` prop is true.",
					"Rendering a non-<label> disables native label association, so `for` will not work.",
					"Use a real <label> in the `render` snippet, or set `nativeLabel` to `false`.",
				);
			}
		} else if (isLabelTag) {
			error(
				"<Field.Label> expected a non-<label> element because the `nativeLabel` prop is false.",
				"Rendering a <label> assumes native label behavior while Sohedra treats it as non-native,",
				"which can cause unexpected pointer behavior. Use a non-<label> in the `render` snippet,",
				"or set `nativeLabel` to `true`.",
			);
		}
	};

	// A native label points at its control with `for`; a non-native one focuses it on click.
	const own = $derived(
		nativeLabel
			? { for: labelable.controlId ?? undefined, onmousedown: onlabelpress }
			: { onclick: onlabelpress, onpointerdown },
	);
</script>

<Part
	tag="label"
	bind:ref
	state={fieldItemPartState(field.state, item)}
	attrs={fieldStateMapping}
	{...claimed.props}
	{...own}
	{@attach attachTagCheck}
	user={rest}
/>
