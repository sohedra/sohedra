<!--
  @component
  A box that opens the popup when pressed. Renders a `<box>` element.
-->
<script lang="ts">
	import type { KeyEvent } from "@opentui/core";
	import { ComboboxTriggerStore } from "@sohedra/primitives-core/combobox";
	import {
		createChangeEventDetails,
		makeEventPreventable,
		REASONS,
		sohedraId,
	} from "@sohedra/primitives-core/foundation/kernel";
	import { untrack } from "svelte";

	import { useButton, type PressEvent } from "../../foundation/button/index.js";
	import { typeaheadKeyDown } from "../../foundation/collection/index.js";
	import { attachmentProps, Part } from "../../foundation/kernel/index.js";
	import { ComboboxRootContext } from "./combobox-context.js";
	import type { ComboboxTriggerProps } from "./combobox-types.js";

	// 1. Props
	let {
		id: idProp,
		disabled = false,
		ref = $bindable(null),
		...rest
	}: ComboboxTriggerProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.Trigger");
	const trigger = new ComboboxTriggerStore(() => ({ id: idProp, disabled }), {
		combobox,
		defaultId: sohedraId(uid),
	});
	trigger.connect();

	// 3. Shared behaviours
	const button = useButton(() => ({ disabled: trigger.disabled }));

	// 4. Own wiring
	function onPress(event: PressEvent) {
		const { popup, elements } = combobox;
		const isKey = "name" in event;
		if (!elements.reference) return;
		if (!combobox.inputInsidePopup) elements.input?.focus();
		if (!popup.open) popup.setOpenMethod(isKey ? "keyboard" : "mouse");
		popup.setOpen(
			combobox.pressOpen(),
			createChangeEventDetails(REASONS.triggerPress, event, elements.reference),
			{ eventType: "click", keyboardClick: isKey },
		);
	}
	function onKeyDown(event: KeyEvent) {
		if (trigger.disabled) return;
		// Typing on a closed combobox chooses an item. A Space in the name presses nothing.
		if (typeaheadKeyDown(combobox, event)) {
			makeEventPreventable(event).preventSohedraHandler();
			return;
		}
		if (event.name !== "down" && event.name !== "up") return;
		event.preventDefault();
		event.stopPropagation();
		combobox.steps.requestOpen(true, createChangeEventDetails(REASONS.listNavigation, event));
	}
	/** An input outside the popup keeps focus, and has the keys. */
	const isFocusable = $derived(combobox.inputInsidePopup && !trigger.disabled);

	const attachments = attachmentProps((element) => {
		combobox.elements.setTrigger(element);
		return () => combobox.elements.setTrigger(null);
	});
</script>

<Part
	bind:ref
	state={trigger.state}
	{onKeyDown}
	onFocus={() => untrack(combobox.forceMount)}
	{...attachments}
	id={trigger.id}
	{onPress}
	user={rest}
	after={[button.after, { focusable: isFocusable }]}
/>
