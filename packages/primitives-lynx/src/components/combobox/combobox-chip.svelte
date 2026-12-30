<!--
  @component
  An individual chip that represents a value in a multiselectable input. Renders a `<view>` element.
-->
<script lang="ts">
	import {
		chipFocusAfterMove,
		comboboxChipMove,
		ComboboxChipStore,
	} from "@sohedra/primitives-core/combobox";
	import { isTypingKey } from "@sohedra/primitives-core/foundation/filter";
	import { createChangeEventDetails, REASONS } from "@sohedra/primitives-core/foundation/kernel";
	import type { LynxKeyEvent } from "@sohedra/svelte-lynx";
	import { flushSync } from "svelte";

	import { attachCollectionItem } from "../../foundation/collection/index.js";
	import { pressInField } from "../../foundation/filter/index.js";
	import {
		attachmentProps,
		DirectionContext,
		isKeyTaken,
		isPhone,
		keyFactsOf,
		lynxPlatform,
		Part,
		type LynxTypes,
		takeKey,
		useFocusRecord,
	} from "../../foundation/kernel/index.js";
	import { readMove } from "../../foundation/move/index.js";
	import { letChipPressOn, withoutRemovePress } from "./combobox-chip-press.js";
	import {
		ComboboxChipContext,
		ComboboxChipsContext,
		ComboboxRootContext,
	} from "./combobox-context.js";
	import type { ComboboxChipProps } from "./combobox-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ComboboxChipProps = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.Chip");
	const chips = ComboboxChipsContext.get("Combobox.Chip");
	const chip = new ComboboxChipStore<LynxTypes>({ combobox, chips: { collection: chips } });
	ComboboxChipContext.set(chip);
	const direction = DirectionContext.current();

	// 4. Own wiring
	const record = useFocusRecord();
	/**
	 * The arrows move between chips; Backspace and Delete remove this one; typing and the vertical arrows
	 * go back to the input.
	 */
	function onkeydown(event: LynxKeyEvent) {
		if (!chip.interactive || isKeyTaken(event)) return;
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
		takeKey(event);
		const target = next === undefined ? combobox.elements.input : chips.elementAt(next);
		if (!target) return;
		lynxPlatform.focus.focus(target);
		if (next === undefined && isTypingKey(key)) {
			pressInField(target, event);
		}
	}
	const attachments = attachmentProps(
		attachCollectionItem(chip.entry, () => ({ disabled: false, label: undefined })),
	);
</script>

<Part
	bind:ref
	state={chip.state}
	ontap={letChipPressOn}
	{...isPhone() ? {} : { focusable: true, onkeydown, ...record.props }}
	{...attachments}
	user={rest}
	after={withoutRemovePress}
/>
