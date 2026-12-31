<!--
  @component
  A view that opens the popup when pressed. Renders a `<view>` element.
-->
<script lang="ts">
	import { ComboboxTriggerStore } from "@sohedra/primitives-core/combobox";
	import {
		createChangeEventDetails,
		makeEventPreventable,
		REASONS,
		sohedraId,
	} from "@sohedra/primitives-core/foundation/kernel";
	import type { LynxKeyEvent } from "@sohedra/svelte-lynx";

	import { useButton, type PressEvent } from "../../foundation/button/index.js";
	import { typeaheadKeyDown } from "../../foundation/collection/index.js";
	import { takeTypedKey } from "../../foundation/filter/index.js";
	import {
		attachmentProps,
		isPhone,
		keepLayout,
		mergePropsN,
		Part,
		takeKey,
	} from "../../foundation/kernel/index.js";
	import {
		attachOpener,
		isTriggerPress,
		useListTriggerPress,
	} from "../../foundation/list/index.js";
	import { comboboxControlStateMapping } from "./combobox-attributes.js";
	import { ComboboxRootContext } from "./combobox-context.js";
	import { focusComboboxControl } from "./combobox-focus.js";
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
	const button = useButton(() => ({
		disabled: trigger.disabled,
		tabStop: combobox.inputInsidePopup,
	}));
	const press = useListTriggerPress({
		popup: combobox.popup,
		get triggerElement() {
			return combobox.elements.trigger;
		},
		changeTrigger: () => combobox.elements.reference,
		pressOpen: () => (trigger.disabled ? null : combobox.pressOpen()),
		releasePress: (event) => combobox.triggerReleased(event, { outside: true }),
	});

	// 4. Own wiring
	/** An input outside the popup has the keys, whatever the mouse presses. */
	function onmousedown() {
		if (!trigger.disabled && !combobox.inputInsidePopup) {
			focusComboboxControl(combobox);
		}
	}
	function onkeydown(event: LynxKeyEvent) {
		if (trigger.disabled) return;
		// Typing on a closed combobox chooses an item. A Space in the name presses nothing.
		if (typeaheadKeyDown(combobox, event)) {
			makeEventPreventable(event).preventSohedraHandler();
		}
		// A letter chose an item, or none: a list around the combobox doesn't look for one too.
		if (combobox.typeaheadEnabled) {
			takeTypedKey(event);
		}
		if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
		takeKey(event);
		combobox.steps.requestOpen(true, createChangeEventDetails(REASONS.listNavigation, event));
		focusComboboxControl(combobox);
	}
	function ontap(event: PressEvent) {
		// A mouse opened or closed it as its button went down.
		if (event.type !== "keydown" && isTriggerPress(combobox.popup)) return;
		const { popup, elements } = combobox;
		const isKey = event.type === "keydown";
		// An input that the app took away names nothing any more.
		const reference = elements.reference ?? elements.trigger;
		if (!reference) return;
		if (!popup.open) {
			popup.setOpenMethod(isKey ? "keyboard" : isPhone() ? "touch" : "mouse");
		}
		popup.setOpen(
			combobox.pressOpen(),
			createChangeEventDetails(REASONS.triggerPress, event, reference),
			{ eventType: "click", keyboardClick: isKey },
		);
	}

	const attachments = attachmentProps((element) => {
		combobox.elements.setTrigger(element);
		attachOpener(element, (event) => {
			// A press on an open combobox's label is one outside its popup.
			if (!trigger.disabled && !combobox.popup.open) {
				ontap(event);
			}
		});
		return () => combobox.elements.setTrigger(null);
	});
	// A phone sends the page no key, and has no mouse. The items mount, which typing on it finds.
	const own = isPhone()
		? {}
		: mergePropsN([press, { onmousedown, onkeydown, onfocus: () => combobox.forceMount() }]);
</script>

<Part
	bind:ref
	state={trigger.state}
	attrs={comboboxControlStateMapping}
	ignore-focus={!combobox.inputInsidePopup || undefined}
	onlayoutchange={keepLayout}
	{...own}
	{...attachments}
	id={trigger.id}
	{ontap}
	user={rest}
	after={button.after}
/>
