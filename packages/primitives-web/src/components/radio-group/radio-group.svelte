<!--
  @component
  Provides shared state to a series of radio buttons. Renders a `<div>` element.
-->
<script lang="ts" generics="Value = unknown">
	import { bound, watch } from "@sohedra/primitives-core/foundation/kernel";
	import { RadioGroupStore } from "@sohedra/primitives-core/radio-group";
	import type { Attachment } from "svelte/attachments";
	import type { FocusEventHandler, KeyboardEventHandler } from "svelte/elements";

	import { useRovingFocusRoot } from "../../foundation/composite/index.js";
	import {
		FieldRootContext,
		FieldsetRootContext,
		fieldValidationProps,
		fieldValidityMapping,
		LabelableContext,
		NULL_FIELD,
		NULL_FIELDSET,
		NULL_LABELABLE,
	} from "../../foundation/form/index.js";
	import {
		attachmentProps,
		contains,
		DirectionContext,
		elementOf,
		LTR,
		mergePropsN,
		Part,
		webPlatform,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { RadioGroupContext } from "./radio-group-context.js";
	import type { RadioGroupProps } from "./radio-group-types.js";

	// 1. Props
	let {
		value = $bindable(),
		defaultValue,
		onValueChange,
		disabled,
		readOnly,
		required,
		name,
		form,
		id,
		inputRef = $bindable(null),
		ref = $bindable(null),
		...rest
	}: RadioGroupProps<Value> = $props();

	// 2. Store and context
	const direction = DirectionContext.getOr(LTR);
	const group = new RadioGroupStore<WebTypes, Value>(
		() => ({
			defaultValue,
			onValueChange,
			disabled,
			readOnly,
			required,
			name,
			form,
			direction: direction.direction,
		}),
		{
			value: bound(
				() => value,
				(next) => (value = next),
			),
			field: FieldRootContext.getOr(NULL_FIELD),
			fieldset: FieldsetRootContext.getOr(NULL_FIELDSET),
			labelable: LabelableContext.getOr(NULL_LABELABLE),
			order: webPlatform.order,
		},
	);
	group.connect();
	// Boundary: the context holds one store type; the group's value type never reaches its radios.
	RadioGroupContext.set(group as unknown as RadioGroupStore<WebTypes>);

	// 3. Shared behaviours
	const roving = useRovingFocusRoot(group.roving);
	const validation = fieldValidationProps(group.field, group.labelable, group);

	// 4. Own wiring
	const onfocusout: FocusEventHandler<HTMLElement> = (event) => {
		if (!contains(event.currentTarget, elementOf(event.relatedTarget))) {
			group.focusLeft();
		}
	};

	// Capture phase: before the roving keydown moves focus to the next radio.
	const onkeydowncapture: KeyboardEventHandler<HTMLElement> = (event) => {
		if (event.key.startsWith("Arrow")) {
			group.arrowKeyDown();
		}
	};

	const attachRoot: Attachment<HTMLElement> = (element) => group.setRootElement(element);

	// `bind:inputRef` follows the forwarded input.
	watch(
		() => group.forwardedInput,
		(input) => {
			// Boundary: core holds the radios' inputs as elements; a radio adds only its `<input>`.
			inputRef = input as HTMLInputElement | null;
		},
	);
	// `bind:inputRef` lets go of the forwarded input when the group unmounts.
	$effect(() => () => {
		if (inputRef === group.forwardedInput) {
			inputRef = null;
		}
	});

	const own = $derived(
		mergePropsN([roving.props, { onfocusout, onkeydowncapture, ...attachmentProps(attachRoot) }]),
	);
</script>

<Part
	tag="div"
	bind:ref
	state={group.state}
	attrs={fieldValidityMapping}
	id={id ?? undefined}
	role="radiogroup"
	aria-required={group.required || undefined}
	aria-disabled={group.disabled || undefined}
	aria-readonly={group.readOnly || undefined}
	aria-labelledby={group.labelledBy}
	{...own}
	user={rest}
	after={validation}
/>
