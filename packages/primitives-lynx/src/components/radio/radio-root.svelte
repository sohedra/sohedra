<!--
  @component
  Represents the radio button itself. Renders a `<view>` element.
-->
<script lang="ts" generics="Value = unknown">
	import {
		createChangeEventDetails,
		makeEventPreventable,
		REASONS,
	} from "@sohedra/primitives-core/foundation/kernel";
	import { RadioStore } from "@sohedra/primitives-core/radio";
	import type { LynxElement, LynxEvent, LynxKeyEvent } from "@sohedra/svelte-lynx";
	import { untrack } from "svelte";

	import { useRovingFocusItem } from "../../foundation/composite/index.js";
	import {
		FieldItemContext,
		FieldRootContext,
		LabelableContext,
		useCheckedControl,
	} from "../../foundation/form/index.js";
	import {
		attachmentProps,
		isPhone,
		mergePropsN,
		Part,
		type LynxTypes,
	} from "../../foundation/kernel/index.js";
	import { readMove } from "../../foundation/move/index.js";
	import { readPressKey } from "../../foundation/press/index.js";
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
		ref = $bindable(null),
		...rest
	}: RadioRootProps<Value> = $props();

	// 2. Store and context
	const group = RadioGroupContext.getOr(null);
	const labelable = LabelableContext.current();
	const radio = new RadioStore<LynxTypes, Value>(() => ({ value, disabled, readOnly, required }), {
		field: FieldRootContext.current(),
		fieldItem: FieldItemContext.current(),
		group,
		labelable,
	});
	radio.connect();
	RadioRootContext.set(radio);

	// 3. Shared behaviours
	const control = useCheckedControl(radio, () => ({
		isRadio: true,
		// Any of a group's radios answers for the group.
		missing: radio.required && !(group ? group.hasCheckedRadio() : radio.checked),
		ownsLabel: group?.labelable !== labelable,
	}));
	const item =
		group && radio.entry
			? useRovingFocusItem({ roving: group.roving, entry: radio.entry }, () => ({
					disabled: radio.disabled,
					unfocusable: radio.disabled,
					label: undefined,
					active: radio.active,
				}))
			: null;

	// 4. Own wiring
	// Before the roving key handler moves focus: the radio it reaches selects itself. A radio is
	// selected by Space alone.
	function onkeydown(event: LynxKeyEvent) {
		if (readMove(event)) group?.arrowKeyDown();
		if (readPressKey(event) === "enter") makeEventPreventable(event).preventSohedraHandler();
	}

	// An arrow key moved focus here: the radio selects itself.
	function onfocus(event: LynxEvent) {
		if (!radio.focusIn(false)) return;
		const details = createChangeEventDetails<typeof REASONS.none, {}, LynxTypes>(
			REASONS.none,
			event,
			undefined,
			{},
		);
		radio.setChecked(true, details);
	}

	/** The group looks at its radios for the one that is checked. */
	const attachToGroup = (element: LynxElement) => untrack(() => radio.addInput(element));

	const own = mergePropsN([
		item ? { ...item.props, ...attachmentProps(item.attach, attachToGroup) } : undefined,
		isPhone() ? undefined : { onkeydown, onfocus },
		control.props,
	]);
</script>

<Part
	bind:ref
	state={radio.state}
	attrs={radioStateMapping}
	{...own}
	user={rest}
	after={control.after}
/>
