<!--
  @component
  The draggable part of the slider at the tip of the indicator. Renders a `<box>` element.
-->
<script lang="ts">
	import type { KeyEvent, Renderable } from "@opentui/core";
	import { isRovingMove } from "@sohedra/primitives-core/foundation/composite";
	import { REASONS, sohedraId, watch } from "@sohedra/primitives-core/foundation/kernel";
	import { SliderThumbStore } from "@sohedra/primitives-core/slider";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
	import { untrack } from "svelte";

	import { attachCollectionItem } from "../../foundation/collection/index.js";
	import { attachFocusTarget, useFieldInput } from "../../foundation/form/index.js";
	import {
		attachmentProps,
		Part,
		usePlatform,
		type OpenTUITypes,
	} from "../../foundation/kernel/index.js";
	import { readMove } from "../../foundation/move/index.js";
	import { SliderRootContext } from "./slider-context.js";
	import { thumbPlace } from "./slider-styles.js";
	import type { SliderThumbProps } from "./slider-types.js";

	// 1. Props
	let {
		index: indexProp,
		disabled: disabledProp,
		ref = $bindable(null),
		...rest
	}: SliderThumbProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const slider = SliderRootContext.get("Slider.Thumb");
	const thumb = new SliderThumbStore<OpenTUITypes>(
		() => ({ disabled: disabledProp, index: indexProp }),
		{
			slider,
			defaultInputId: sohedraId(uid),
		},
	);
	thumb.connect();
	const index = $derived(thumb.index);

	// 3. Shared behaviours
	const platform = usePlatform();
	const attachInput = useFieldInput(
		{
			field: slider.field,
			labelable: slider.labelable,
			link: slider.link,
			get disabled() {
				return thumb.disabled;
			},
			reset: slider.reset,
		},
		{
			missing: () => false,
			// As Slider.Label's: a range has no one thumb for its label.
			focus(element) {
				if (!thumb.range) {
					platform.focus.focus(element);
				}
			},
		},
	);

	// 4. Own wiring
	function onKeyDown(event: KeyEvent) {
		const input = readMove(event);
		if (event.defaultPrevented || input === null) return;
		// A toolbar or tabs around the slider would take the arrow too.
		if (isRovingMove(input.move)) {
			event.stopPropagation();
		}
		slider.inputChange(slider.moveValue(index, input), index, REASONS.keyboard, event);
		event.preventDefault();
	}

	// The cells the thumb takes along the slider: one, until it is laid out and says otherwise.
	let length = $state(1);
	let box: Renderable | null = null;

	function onSizeChange() {
		if (box) {
			length = (slider.vertical ? box.height : box.width) || 1;
		}
	}

	function onBlur() {
		// OpenTUI also blurs a thumb that is gone or was disabled, which touches no field.
		if (!box) return;
		if (thumb.disabled) {
			slider.setActive(-1);
		} else {
			slider.thumbBlurred(index, thumb);
		}
	}

	const attachThumb = (element: OpenTUIElement) => {
		// Boundary: the thumb is a box, or what a `render` snippet put in its place.
		const renderable = element.renderable as Renderable;
		box = renderable;
		// OpenTUI says nothing of a size the box was given from the start.
		untrack(onSizeChange);
		// OpenTUI leaves the keys with a box that takes no focus any more.
		watch(
			() => thumb.disabled,
			(disabled) => {
				if (disabled) {
					renderable.blur();
				}
			},
		);
		return () => (box = null);
	};
	const attachments = attachmentProps(
		attachCollectionItem(thumb.entry, () => ({ disabled: thumb.disabled, label: undefined })),
		attachInput,
		attachFocusTarget(slider.link, thumb),
		attachThumb,
	);
</script>

<Part
	bind:ref
	state={thumb.state}
	focusable={!thumb.disabled}
	{onKeyDown}
	onFocus={() => slider.thumbFocused(index, thumb)}
	{onBlur}
	{onSizeChange}
	{...attachments}
	{...thumbPlace({
		vertical: slider.vertical,
		rtl: slider.rtl,
		percent: thumb.percent,
		length,
		zIndex: thumb.zIndex,
	})}
	user={rest}
	hidden={!Number.isFinite(thumb.percent)}
/>
