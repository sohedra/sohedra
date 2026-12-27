<!--
  @component
  A view that opens the popup when pressed. Renders a `<view>` element.
-->
<script lang="ts">
	import { ComboboxTriggerStore } from "@sohedra/primitives-core/combobox";
	import {
		createChangeEventDetails,
		REASONS,
		sohedraId,
	} from "@sohedra/primitives-core/foundation/kernel";

	import { useButton, type PressEvent } from "../../foundation/button/index.js";
	import { attachmentProps, isPhone, keepLayout, Part } from "../../foundation/kernel/index.js";
	import { comboboxControlStateMapping } from "./combobox-attributes.js";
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
	function ontap(event: PressEvent) {
		const { popup, elements } = combobox;
		const isKey = event.type === "keydown";
		if (!elements.reference) return;
		if (!popup.open) popup.setOpenMethod(isKey ? "keyboard" : isPhone() ? "touch" : "mouse");
		popup.setOpen(
			combobox.pressOpen(),
			createChangeEventDetails(REASONS.triggerPress, event, elements.reference),
			{ eventType: "click", keyboardClick: isKey },
		);
	}

	const attachments = attachmentProps((element) => {
		combobox.elements.setTrigger(element);
		return () => combobox.elements.setTrigger(null);
	});
</script>

<Part
	bind:ref
	state={trigger.state}
	attrs={comboboxControlStateMapping}
	ignore-focus={!combobox.inputInsidePopup || undefined}
	onlayoutchange={keepLayout}
	{...attachments}
	id={trigger.id}
	{ontap}
	user={rest}
	after={button.after}
/>
