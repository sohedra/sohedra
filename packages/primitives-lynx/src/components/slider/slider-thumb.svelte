<!--
  @component
  The draggable part of the slider at the tip of the indicator. Renders a `<view>` element.
-->
<script lang="ts">
	import { isRovingMove } from "@sohedra/primitives-core/foundation/composite";
	import {
		makeEventPreventable,
		REASONS,
		sohedraId,
	} from "@sohedra/primitives-core/foundation/kernel";
	import { SliderThumbStore } from "@sohedra/primitives-core/slider";
	import type { LynxKeyEvent } from "@sohedra/svelte-lynx";

	import { attachCollectionItem } from "../../foundation/collection/index.js";
	import { attachFocusTarget, useFieldInput } from "../../foundation/form/index.js";
	import {
		attachmentProps,
		isPhone,
		lynxPlatform,
		Part,
		takeKey,
		useFocusRecord,
		type LynxTypes,
	} from "../../foundation/kernel/index.js";
	import { readMove } from "../../foundation/move/index.js";
	import { sliderStateMapping } from "./slider-attributes.js";
	import { SliderRootContext } from "./slider-context.js";
	import { thumbStyle } from "./slider-styles.js";
	import type { SliderThumbProps } from "./slider-types.js";

	// 1. Props
	let {
		index: indexProp,
		disabled,
		getAriaLabel,
		getAriaValueText,
		ref = $bindable(null),
		...rest
	}: SliderThumbProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const slider = SliderRootContext.get("Slider.Thumb");
	const thumb = new SliderThumbStore<LynxTypes>(() => ({ disabled, index: indexProp }), {
		slider,
		defaultInputId: sohedraId(uid),
	});
	thumb.connect();
	const index = $derived(thumb.index);

	// 3. Shared behaviours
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
			// As Slider.Label's: a range has no one thumb for its label, and a phone focuses no view.
			focus(element) {
				if (!thumb.range && !isPhone()) {
					lynxPlatform.focus.focus(element);
				}
			},
		},
	);

	// 4. Own wiring
	function onkeydown(event: LynxKeyEvent) {
		const input = readMove(event);
		// A thumb that is disabled while it has the focus may still hear keys.
		if (input === null || thumb.disabled) return;
		// A toolbar or tabs around the slider would take the arrow too.
		if (isRovingMove(input.move)) {
			makeEventPreventable(event).preventSohedraHandler();
		}
		takeKey(event);
		slider.inputChange(slider.moveValue(index, input), index, REASONS.keyboard, event);
	}

	const record = useFocusRecord();
	// A phone sends the page no key and focuses no view.
	const focus = isPhone()
		? undefined
		: {
				onkeydown,
				onfocus(event: Parameters<typeof record.props.onfocus>[0]) {
					record.props.onfocus(event);
					slider.thumbFocused(index, thumb);
				},
				onblur() {
					record.props.onblur();
					slider.thumbBlurred(index, thumb);
				},
			};

	const label = $derived(getAriaLabel?.(index));
	const valueText = $derived.by(() => {
		const { value } = thumb;
		if (value === undefined) return undefined;
		const formatted = slider.formatValue(value);
		return getAriaValueText ? getAriaValueText(formatted, value, index) : formatted;
	});
	const attachments = attachmentProps(
		attachCollectionItem(thumb.entry, () => ({ disabled: thumb.disabled, label: undefined })),
		attachInput,
		attachFocusTarget(slider.link, thumb),
	);
</script>

<Part
	bind:ref
	state={thumb.state}
	attrs={sliderStateMapping}
	accessibility-element={true}
	accessibility-traits={thumb.disabled ? "adjustable,disabled" : "adjustable"}
	accessibility-label={label}
	accessibility-value={valueText}
	focusable={isPhone() ? undefined : !thumb.disabled}
	{...focus}
	{...attachments}
	style={thumbStyle({
		vertical: slider.vertical,
		rtl: slider.rtl,
		inset: slider.inset,
		percent: thumb.percent,
	})}
	user={rest}
/>
