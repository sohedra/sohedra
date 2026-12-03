<!--
  @component
  A button that opens the dialog. Renders a `<button>` element.
-->
<script lang="ts" generics="Payload = unknown">
	import { partId, REASONS, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { PopupTriggerStore } from "@sohedra/primitives-core/foundation/popup";
	import type { MouseEventHandler } from "svelte/elements";

	import { useButton } from "../../foundation/button/index.js";
	import {
		createChangeEventDetails,
		getInteractionEventType,
		mergePropsN,
		Part,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { popupTriggerStateMapping, usePopupTrigger } from "../../foundation/popup/index.js";
	import { DialogRootContext } from "./dialog-context.js";
	import type { DialogTriggerProps } from "./dialog-types.js";

	// 1. Props
	let {
		handle,
		payload,
		disabled = false,
		nativeButton = true,
		id: idProp,
		ref = $bindable(null),
		...rest
	}: DialogTriggerProps<Payload> = $props();

	const uid = $props.id();
	const id = $derived(partId(idProp, sohedraId(uid)));

	// 2. Store and context
	const root = DialogRootContext.getOr(null);

	// 3. Shared behaviours
	// The trigger's dialog is its handle's while it has one, else its Root's.
	const trigger = usePopupTrigger(root, () => ({ handle, id, disabled, data: { payload } }), {
		part: "Dialog.Trigger",
		view: (store) => store.popup,
	});
	const dialog = $derived(trigger.popup);
	const triggerState = new PopupTriggerStore<WebTypes>(() => ({
		popup: dialog.popup,
		id,
		disabled,
	}));
	const button = useButton(() => ({ disabled, native: nativeButton }));

	// 4. Own wiring
	// A press opens the dialog, or closes it from the trigger that owns it.
	const onclick: MouseEventHandler<HTMLElement> = (event) => {
		dialog.pressTrigger(
			event.currentTarget,
			createChangeEventDetails(REASONS.triggerPress, event, event.currentTarget),
			{ eventType: getInteractionEventType(event) },
		);
	};

	// The press and the shared behaviour handle the same events, so they are merged here, in this
	// order; `Part` merges the user's props over them.
	const own = $derived(mergePropsN([{ onclick }, trigger.props]));
</script>

<Part
	tag="button"
	bind:ref
	state={triggerState.state}
	attrs={popupTriggerStateMapping}
	{...own}
	{id}
	aria-haspopup="dialog"
	aria-expanded={dialog.popup.activeTrigger.isOpenedBy(id)}
	aria-controls={dialog.popup.triggerPopupId(id)}
	user={rest}
	after={button.after}
/>
