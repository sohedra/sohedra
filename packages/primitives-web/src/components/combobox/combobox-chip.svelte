<!--
  @component
  An individual chip that represents a value in a multiselectable input. Renders a `<div>`
  element.
-->
<script lang="ts">
	import { ComboboxChipStore } from "@sohedra/primitives-core/combobox";
	import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
	import { flushSync } from "svelte";
	import type { KeyboardEventHandler } from "svelte/elements";

	import { attachCollectionItem } from "../../foundation/collection/index.js";
	import {
		attachmentProps,
		createChangeEventDetails,
		DirectionContext,
		isHTMLElement,
		Part,
		stopEvent,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import {
		ComboboxChipContext,
		ComboboxChipsContext,
		ComboboxRootContext,
	} from "./combobox-context.js";
	import { previousChipKey } from "./combobox-input-keys.js";
	import type { ComboboxChipProps } from "./combobox-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ComboboxChipProps = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.Chip");
	const chips = ComboboxChipsContext.get("Combobox.Chip");
	const chip = new ComboboxChipStore<WebTypes>({ combobox, chips: { collection: chips } });
	ComboboxChipContext.set(chip);
	const direction = DirectionContext.current();

	// 4. Own wiring
	const focusInput = () => {
		const input = combobox.elements.input;
		if (isHTMLElement(input)) {
			input.focus();
		}
	};

	// The arrows move between chips; Backspace and Delete remove this one; typing and the
	// vertical arrows go back to the input.
	const onkeydown: KeyboardEventHandler<HTMLElement> = (event) => {
		if (!chip.interactive) {
			return;
		}
		const rtl = direction.direction === "rtl";
		const index = chip.index;
		let next: number | undefined = index;
		if (event.key === previousChipKey(rtl)) {
			event.preventDefault();
			next = index > 0 ? index - 1 : undefined;
		} else if (event.key === previousChipKey(!rtl)) {
			event.preventDefault();
			next = index < chips.size - 1 ? index + 1 : undefined;
		} else if (event.key === "Backspace" || event.key === "Delete") {
			stopEvent(event);
			next = chip.removeByKey(event);
			// The removal renders before focus moves, so the chips are the remaining ones.
			flushSync();
		} else if (event.key === "Enter" || event.key === " ") {
			stopEvent(event);
			next = undefined;
		} else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
			stopEvent(event);
			combobox.steps.requestOpen(true, createChangeEventDetails(REASONS.listNavigation, event));
			// The input may mount as the popup opens.
			flushSync();
			next = undefined;
		} else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
			next = undefined;
		}
		if (next === undefined) {
			focusInput();
		} else {
			const element = chips.elementAt(next);
			if (isHTMLElement(element)) {
				element.focus();
			}
		}
	};

	// The chip's place among the chips.
	const attachments = attachmentProps(attachCollectionItem(chip.entry, () => undefined));
</script>

<Part
	tag="div"
	bind:ref
	state={chip.state}
	tabindex={-1}
	aria-disabled={chip.disabled || undefined}
	aria-readonly={combobox.readOnly || undefined}
	{onkeydown}
	{...attachments}
	user={rest}
/>
