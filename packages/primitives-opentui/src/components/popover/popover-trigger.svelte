<!--
  @component
  A box that opens the popover when pressed. Renders a `<box>` element.
-->
<script lang="ts" generics="Payload = unknown">
	import {
		createChangeEventDetails,
		partId,
		REASONS,
		sohedraId,
	} from "@sohedra/primitives-core/foundation/kernel";
	import { PopupTriggerStore } from "@sohedra/primitives-core/foundation/popup";
	import { OPEN_DELAY } from "@sohedra/primitives-core/popover";

	import { useButton, type PressEvent } from "../../foundation/button/index.js";
	import { useFieldsetButton } from "../../foundation/form/index.js";
	import { Part, type OpenTUITypes } from "../../foundation/kernel/index.js";
	import { usePopupTrigger } from "../../foundation/popup/index.js";
	import { PopoverRootContext } from "./popover-context.js";
	import type { PopoverTriggerProps } from "./popover-types.js";

	// 1. Props
	let {
		handle,
		payload,
		openOnHover = false,
		delay = OPEN_DELAY,
		closeDelay = 0,
		disabled: isDisabled = false,
		id: idProp,
		ref = $bindable(null),
		...rest
	}: PopoverTriggerProps<Payload> = $props();

	const uid = $props.id();
	const id = $derived(partId(idProp, sohedraId(uid)));

	// 2. Store and context
	const root = PopoverRootContext.getOr(null);
	const fieldset = useFieldsetButton();
	const disabled = $derived(isDisabled || fieldset.disabled);

	// 3. Shared behaviours
	// The trigger's popover is its handle's while it has one, else its Root's.
	const trigger = usePopupTrigger(
		root,
		() => ({
			handle,
			id,
			// As in a browser, a fieldset that is off keeps the presses, and not the mouse over the trigger.
			disabled: isDisabled,
			data: { payload, disabled: isDisabled, openOnHover, closeDelay },
			hover: { openOnHover, delay, closeDelay },
		}),
		{ part: "Popover.Trigger" },
	);
	const popover = $derived(trigger.store);
	const triggerState = new PopupTriggerStore<OpenTUITypes>(() => ({
		popup: popover.popup,
		id,
		disabled,
	}));
	const button = useButton(() => ({ disabled }));

	// 4. Own wiring
	function onPress(event: PressEvent) {
		trigger.press(event, (element) =>
			popover.pressTrigger(
				{ element, disabled },
				createChangeEventDetails(REASONS.triggerPress, event, element),
				{ keyboardClick: "name" in event, eventType: "click" },
			),
		);
	}
</script>

<Part
	bind:ref
	state={triggerState.state}
	{...trigger.props}
	{id}
	{onPress}
	user={rest}
	after={button.after}
/>
