<!--
  @component
  Represents the radio button itself. Renders a `<span>` element and a hidden `<input>` beside it.
-->
<script lang="ts" generics="Value = unknown">
	import { bound, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { RadioStore } from "@sohedra/primitives-core/radio";
	import { untrack } from "svelte";
	import type { Attachment } from "svelte/attachments";
	import type { FocusEventHandler, KeyboardEventHandler } from "svelte/elements";

	import { ACTIVE_COMPOSITE_ITEM } from "../../foundation/collection/index.js";
	import { useRovingFocusItem } from "../../foundation/composite/index.js";
	import {
		FieldItemContext,
		FieldRootContext,
		LabelableContext,
		NULL_FIELD,
		NULL_FIELD_ITEM,
		NULL_LABELABLE,
		useCheckedControl,
	} from "../../foundation/form/index.js";
	import { mergePropsN, Part, type WebTypes } from "../../foundation/kernel/index.js";
	import { RadioGroupContext } from "../radio-group/radio-group-context.js";
	import { radioStateMapping } from "./radio-attributes.js";
	import { RadioRootContext } from "./radio-context.js";
	import type { RadioRootProps } from "./radio-types.js";

	// 1. Props
	let {
		value,
		disabled,
		readOnly,
		required,
		id,
		nativeButton = false,
		"aria-labelledby": ariaLabelledBy,
		inputRef = $bindable(null),
		ref = $bindable(null),
		...rest
	}: RadioRootProps<Value> = $props();

	const uid = $props.id();

	// 2. Store and context
	const group = RadioGroupContext.getOr(null);
	const radio = new RadioStore<WebTypes, Value>(
		() => ({
			value,
			disabled,
			readOnly,
			required,
			id,
			nativeButton,
			labelledBy: ariaLabelledBy,
			label: rest["aria-label"],
		}),
		{
			field: FieldRootContext.getOr(NULL_FIELD),
			fieldItem: FieldItemContext.getOr(NULL_FIELD_ITEM),
			group,
			labelable: LabelableContext.getOr(NULL_LABELABLE),
			inputId: sohedraId(uid, "input"),
		},
	);
	radio.connect();
	RadioRootContext.set(radio);

	// 3. Shared behaviours
	const input = bound(
		() => inputRef,
		(element) => (inputRef = element),
	);
	const control = useCheckedControl(radio, () => ({
		type: "radio",
		rootId: sohedraId(uid),
		native: nativeButton,
		form: radio.form,
		name: radio.name,
		value: radio.inputValue,
		readOnly: radio.readOnly,
		inputValidation: false,
		skipsPrevented: true,
		inputRef: input,
	}));
	const item =
		group && radio.entry ? useRovingFocusItem({ roving: group.roving, entry: radio.entry }) : null;

	// 4. Own wiring
	// A radio only activates with Space: preventing Enter's default keeps the button wiring (and a
	// native button) from turning it into a click.
	const onkeydown: KeyboardEventHandler<HTMLElement> = (event) => {
		if (event.key === "Enter") {
			event.preventDefault();
		}
	};

	// An arrow key moved focus here: the radio selects itself by clicking its hidden input.
	const onfocus: FocusEventHandler<HTMLElement> = (event) => {
		if (radio.focusIn(event.defaultPrevented)) {
			control.input?.click();
		}
	};

	const attachGroupInput: Attachment<HTMLInputElement> = (element) =>
		untrack(() => radio.addInput(element));

	// The roving item's tab stop and focus tracking come first; in a group, the radio's tab index
	// also covers the server render, before the item registers.
	const own = $derived(
		mergePropsN([
			item?.props,
			{ ...(item ? { tabindex: radio.tabIndex } : undefined), onkeydown, onfocus },
			control.props,
			{ [ACTIVE_COMPOSITE_ITEM]: radio.active ? "" : undefined },
		]),
	);
</script>

<!-- No whitespace between the elements: it would render text beside the radio. -->
<Part
	tag="span"
	bind:ref
	state={radio.state}
	attrs={radioStateMapping}
	id={control.id}
	role="radio"
	aria-checked={radio.checked}
	{...own}
	user={rest}
	after={control.after}
/><input {...control.hidden} {@attach attachGroupInput} />
