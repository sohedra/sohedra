<!--
  A NumberField scrubbed through its ScrubArea: the demo's area is empty, this one holds a cursor
  and a label, can unmount mid-scrub, and can have a second area with its own cursor. A Root (every
  other prop forwarded), an optional Input before or after the area.
-->
<script lang="ts">
	import { NumberField } from "#lib/components/number-field/index.js";
	import type {
		NumberFieldInputProps,
		NumberFieldRootProps,
		NumberFieldScrubAreaCursorProps,
		NumberFieldScrubAreaProps,
	} from "#lib/components/number-field/number-field-types.js";

	let {
		withInput = true,
		inputFirst = true,
		inputProps = {},
		scrubAreaProps = {},
		scrubAreaMounted = true,
		withCursor = true,
		cursorProps = {},
		secondArea = false,
		onlabelclick,
		...rootProps
	}: NumberFieldRootProps & {
		withInput?: boolean;
		/** Puts the Input before the ScrubArea (the default) or after it. */
		inputFirst?: boolean;
		inputProps?: Partial<NumberFieldInputProps>;
		scrubAreaProps?: Partial<NumberFieldScrubAreaProps> & Record<string, unknown>;
		/** `false` unmounts the ScrubArea. */
		scrubAreaMounted?: boolean;
		withCursor?: boolean;
		cursorProps?: Partial<NumberFieldScrubAreaCursorProps> & Record<string, unknown>;
		/** Adds a second ScrubArea (`data-testid="scrub-area-2"`) with its own cursor. */
		secondArea?: boolean;
		/** Puts a `<label>Amount</label>` with this click handler inside the ScrubArea. */
		onlabelclick?: (event: MouseEvent) => void;
	} = $props();
</script>

<NumberField.Root {...rootProps}>
	{#if withInput && inputFirst}<NumberField.Input {...inputProps} />{/if}
	{#if scrubAreaMounted}
		<NumberField.ScrubArea {...scrubAreaProps}>
			{#if onlabelclick}
				<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions, a11y_label_has_associated_control -->
				<label onclick={onlabelclick}>Amount</label>
			{/if}
			{#if withCursor}<NumberField.ScrubAreaCursor {...cursorProps} />{/if}
		</NumberField.ScrubArea>
	{/if}
	{#if secondArea}
		<NumberField.ScrubArea data-testid="scrub-area-2">
			<NumberField.ScrubAreaCursor {...cursorProps} />
		</NumberField.ScrubArea>
	{/if}
	{#if withInput && !inputFirst}<NumberField.Input {...inputProps} />{/if}
</NumberField.Root>
