<!--
  The canonical Slider: a Root (`data-testid="root"`, every other prop, `bind:value`) with an
  optional Label and Value, a Control, and the thumbs in a Track with an Indicator.
-->
<script lang="ts">
	import { DirectionProvider } from "#lib/components/direction-provider/index.js";
	import type { FieldRootProps } from "#lib/components/field/field-types.js";
	import { Field } from "#lib/components/field/index.js";
	import { Slider } from "#lib/components/slider/index.js";
	import type {
		SliderControlProps,
		SliderRootProps,
		SliderThumbProps,
	} from "#lib/components/slider/slider-types.js";

	type ThumbSpec = SliderThumbProps & { "data-testid"?: string };

	let {
		thumbs = 1,
		track = true,
		label,
		withValue = false,
		controlProps = {},
		trackText = false,
		child = false,
		controlButton,
		outsideButton,
		elsewhere = false,
		dropRef = false,
		field,
		direction,
		value = $bindable(),
		...rootProps
	}: SliderRootProps & {
		/** A count (each thumb `data-testid="thumb"`, with its `index` in a range), or each thumb's props. */
		thumbs?: number | ThumbSpec[];
		/** Puts the thumbs in a Track with an Indicator; `false` puts them in the Control. */
		track?: boolean;
		/** A Slider.Label (`data-testid="label"`) with this text. */
		label?: string;
		/** Adds a Slider.Value (`data-testid="value"`). */
		withValue?: boolean;
		controlProps?: SliderControlProps & { "data-testid"?: string };
		/** A text span before the thumbs. */
		trackText?: boolean;
		/** A span in each thumb. */
		child?: boolean;
		/** A button with this text after the thumbs, in the Control. */
		controlButton?: string;
		/** A button with this text after the slider. */
		outsideButton?: string;
		/** A div (`data-testid="elsewhere"`) after the slider. */
		elsewhere?: boolean;
		/** Renders the Control through a snippet that leaves out its attachments. */
		dropRef?: boolean;
		/** Puts the slider in a Field.Root with these props. */
		field?: FieldRootProps & { "data-testid"?: string };
		/** Puts the slider in a `<div dir>` with a DirectionProvider. */
		direction?: "ltr" | "rtl";
	} = $props();

	const thumbSpecs: ThumbSpec[] = $derived(
		typeof thumbs === "number"
			? Array.from({ length: thumbs }, (_, index) =>
					thumbs === 1 ? { "data-testid": "thumb" } : { index, "data-testid": "thumb" },
				)
			: thumbs,
	);
</script>

{#snippet thumbList()}
	{#if trackText}
		<span data-testid="track-text">Track</span>
	{/if}
	{#each thumbSpecs as thumb, position (position)}
		<Slider.Thumb {...thumb}>
			{#if child}
				<span data-testid="child"></span>
			{/if}
		</Slider.Thumb>
	{/each}
	{#if controlButton}
		<button type="button">{controlButton}</button>
	{/if}
{/snippet}

{#snippet content()}
	{#if track}
		<Slider.Track data-testid="track">
			<Slider.Indicator data-testid="indicator" />
			{@render thumbList()}
		</Slider.Track>
	{:else}
		{@render thumbList()}
	{/if}
{/snippet}

{#snippet slider()}
	<Slider.Root data-testid="root" bind:value {...rootProps}>
		{#if label !== undefined}
			<Slider.Label data-testid="label">{label}</Slider.Label>
		{/if}
		{#if withValue}
			<Slider.Value data-testid="value" />
		{/if}
		{#if dropRef}
			<Slider.Control data-testid="control">
				{#snippet render({ props, children })}
					<!-- `Object.entries` leaves out the symbol-keyed attachments, the ref among them. -->
					<div {...Object.fromEntries(Object.entries(props))}>{@render children?.()}</div>
				{/snippet}
				{@render content()}
			</Slider.Control>
		{:else}
			<Slider.Control data-testid="control" {...controlProps}>{@render content()}</Slider.Control>
		{/if}
	</Slider.Root>
{/snippet}

{#snippet placed()}
	{#if field}
		<Field.Root {...field}>{@render slider()}</Field.Root>
	{:else}
		{@render slider()}
	{/if}
{/snippet}

{#if direction}
	<div dir={direction}>
		<DirectionProvider {direction}>{@render placed()}</DirectionProvider>
	</div>
{:else}
	{@render placed()}
{/if}
{#if outsideButton}
	<button type="button">{outsideButton}</button>
{/if}
{#if elsewhere}
	<div data-testid="elsewhere"></div>
{/if}
