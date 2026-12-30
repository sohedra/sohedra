<!--
  @component
  An individual chip that represents a value in a multiselectable input. Renders a `<box>` element.
-->
<script lang="ts">
	import type { InputRenderable, KeyEvent, Renderable } from "@opentui/core";
	import {
		chipFocusAfterMove,
		comboboxChipMove,
		ComboboxChipStore,
	} from "@sohedra/primitives-core/combobox";
	import { isTypingKey } from "@sohedra/primitives-core/foundation/filter";
	import { createChangeEventDetails, REASONS } from "@sohedra/primitives-core/foundation/kernel";
	import { flushSync } from "svelte";

	import { attachCollectionItem } from "../../foundation/collection/index.js";
	import {
		attachmentProps,
		DirectionContext,
		keyFactsOf,
		Part,
		skipInTabOrder,
		type OpenTUITypes,
	} from "../../foundation/kernel/index.js";
	import { readMove } from "../../foundation/move/index.js";
	import {
		ComboboxChipContext,
		ComboboxChipsContext,
		ComboboxRootContext,
	} from "./combobox-context.js";
	import { chipBoxes } from "./combobox-marks.js";
	import type { ComboboxChipProps } from "./combobox-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ComboboxChipProps = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.Chip");
	const chips = ComboboxChipsContext.get("Combobox.Chip");
	const chip = new ComboboxChipStore<OpenTUITypes>({ combobox, chips: { collection: chips } });
	ComboboxChipContext.set(chip);
	const direction = DirectionContext.current();

	// 4. Own wiring
	/**
	 * The arrows move between chips; Backspace and Delete remove this one; typing and the vertical arrows
	 * go back to the input.
	 */
	function onKeyDown(event: KeyEvent) {
		if (!chip.interactive) return;
		const key = keyFactsOf(event);
		const move = readMove(event);
		const chipMove =
			move === null ? "none" : comboboxChipMove(move.move, direction.direction === "rtl");
		let next = chipFocusAfterMove(chipMove, chip.index, chips.size);
		if (chipMove === "open") {
			combobox.steps.requestOpen(true, createChangeEventDetails(REASONS.listNavigation, event));
			// The input may mount as the popup opens.
			flushSync();
		} else if (key.key === "Backspace" || key.key === "Delete") {
			next = chip.removeByKey(event);
			// The removal renders before focus moves, so the chips are the remaining ones.
			flushSync();
		} else if (key.key.length === 1 || key.key === "Enter") {
			if (key.ctrlKey || key.metaKey || key.altKey) return;
			next = undefined;
		} else if (chipMove === "none") {
			return;
		}
		event.preventDefault();
		event.stopPropagation();
		const target = next === undefined ? combobox.elements.input : chips.elementAt(next);
		target?.focus();
		// OpenTUI hands a key to what had focus as it came: the input gets a typed character from here.
		if (next === undefined && isTypingKey(key)) {
			// Boundary: the element is an `<input>`, or what a `render` snippet put in its place.
			(target?.renderable as Partial<InputRenderable> | undefined)?.insertText?.(key.key);
		}
	}
	const attachments = attachmentProps(
		attachCollectionItem(chip.entry, () => ({ disabled: false, label: undefined })),
		chipBoxes.attach,
		// The arrows reach it from the input, not Tab. Boundary: an attached box has its renderable.
		(element) => skipInTabOrder(element.renderable as Renderable, () => true),
	);
</script>

<Part
	bind:ref
	state={chip.state}
	focusable
	{onKeyDown}
	onMouseDown={(event) => event.preventDefault()}
	{...attachments}
	user={rest}
/>
