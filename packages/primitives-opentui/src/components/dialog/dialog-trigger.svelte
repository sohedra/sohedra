<!--
  @component
  A box that opens the dialog when pressed. Renders a `<box>` element.
-->
<script lang="ts" generics="Payload = unknown">
	import {
		createChangeEventDetails,
		partId,
		REASONS,
		sohedraId,
	} from "@sohedra/primitives-core/foundation/kernel";
	import { PopupTriggerStore } from "@sohedra/primitives-core/foundation/popup";

	import { useButton, type PressEvent } from "../../foundation/button/index.js";
	import { useFieldsetButton } from "../../foundation/form/index.js";
	import { Part, type OpenTUITypes } from "../../foundation/kernel/index.js";
	import { usePopupTrigger } from "../../foundation/popup/index.js";
	import { DialogRootContext } from "./dialog-context.js";
	import type { DialogTriggerProps } from "./dialog-types.js";

	// 1. Props
	let {
		handle,
		payload,
		disabled: isDisabled = false,
		id: idProp,
		ref = $bindable(null),
		...rest
	}: DialogTriggerProps<Payload> = $props();

	const uid = $props.id();
	const id = $derived(partId(idProp, sohedraId(uid)));

	// 2. Store and context
	const root = DialogRootContext.getOr(null);
	const fieldset = useFieldsetButton();
	const disabled = $derived(isDisabled || fieldset.disabled);

	// 3. Shared behaviours
	// The trigger's dialog is its handle's while it has one, else its Root's.
	const trigger = usePopupTrigger(root, () => ({ handle, id, disabled, data: { payload } }), {
		part: "Dialog.Trigger",
	});
	const dialog = $derived(trigger.store);
	const triggerState = new PopupTriggerStore<OpenTUITypes>(() => ({
		popup: dialog.popup,
		id,
		disabled,
	}));
	const button = useButton(() => ({ disabled }));

	// 4. Own wiring
	function onPress(event: PressEvent) {
		trigger.press(event, (element) =>
			dialog.pressTrigger(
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
