<!--
  @component
  A box that opens the popup when pressed. Renders a `<box>` element.
-->
<script lang="ts">
	import type { KeyEvent, MouseEvent } from "@opentui/core";
	import { ComboboxTriggerStore } from "@sohedra/primitives-core/combobox";
	import { isTypingKey } from "@sohedra/primitives-core/foundation/filter";
	import {
		createChangeEventDetails,
		makeEventPreventable,
		REASONS,
		sohedraId,
	} from "@sohedra/primitives-core/foundation/kernel";
	import { untrack } from "svelte";

	import { useButton } from "../../foundation/button/index.js";
	import { typeaheadKeyDown } from "../../foundation/collection/index.js";
	import { attachmentProps, keyFactsOf, mergePropsN, Part } from "../../foundation/kernel/index.js";
	import { useListTriggerPress } from "../../foundation/list/index.js";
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
	const press = useListTriggerPress({
		popup: combobox.popup,
		get triggerElement() {
			return combobox.elements.trigger;
		},
		changeTrigger: () => combobox.elements.reference,
		pressOpen: () => (trigger.disabled ? null : combobox.pressOpen()),
		releasePress: combobox.triggerReleased,
	});

	// 4. Own wiring
	/** An input outside the popup has focus and the keys; the trigger only without one. */
	const isFocusable = $derived(
		!trigger.disabled && combobox.focusElement === combobox.elements.trigger,
	);
	function onMouseDown(event: MouseEvent) {
		if (trigger.disabled || event.button !== 0 || isFocusable) return;
		combobox.elements.input?.focus();
		event.preventDefault();
	}
	function onKeyDown(event: KeyEvent) {
		if (trigger.disabled) return;
		// Typing on a closed combobox chooses an item. A Space in the name presses nothing.
		if (typeaheadKeyDown(combobox, event)) {
			makeEventPreventable(event).preventSohedraHandler();
			return;
		}
		// A letter chose an item, or none: a menu around the combobox doesn't look for one too.
		if (combobox.typeaheadEnabled && isTypingKey(keyFactsOf(event))) {
			makeEventPreventable(event).preventSohedraHandler();
			return;
		}
		if (event.name !== "down" && event.name !== "up") return;
		event.preventDefault();
		event.stopPropagation();
		if (combobox.popup.open) {
			combobox.elements.input?.focus();
			return;
		}
		combobox.steps.requestOpen(true, createChangeEventDetails(REASONS.listNavigation, event));
	}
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
	{...mergePropsN([{ onMouseDown }, press, attachments])}
	id={trigger.id}
	user={rest}
	after={[button.after, { focusable: isFocusable }]}
/>
