<!--
  Slider in a Field and a Form, with its own and the Field's labels: the demo can't hold a Form,
  a native form around it, the Field's other parts or a value bound to the app's state.
-->
<script lang="ts" module>
	export type ThumbSpec = {
		key?: string;
		show?: boolean;
		props?: Record<string, unknown>;
	};
</script>

<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { Form } from "#lib/components/form/index.js";
	import { Slider } from "#lib/components/slider/index.js";
	import type { SliderRootProps } from "#lib/components/slider/slider-types.js";

	let {
		root = {},
		control = {},
		thumbs = [{}],
		track = false,
		showValue = false,
		sliderLabel,
		field,
		fieldLabel = false,
		description = false,
		error = false,
		form,
		externalForm,
		binding = false,
		initial,
	}: {
		/** The Slider.Root's props. */
		root?: SliderRootProps;
		/** The Slider.Control's props. */
		control?: Record<string, unknown>;
		thumbs?: ThumbSpec[];
		/** Puts the thumbs in a Track. */
		track?: boolean;
		/** A Slider.Value (`data-testid="value"`) and an Indicator. */
		showValue?: boolean;
		/** A Slider.Label (`data-testid="label"`) with this text. */
		sliderLabel?: string;
		/** A Field.Root around the slider, with these props. */
		field?: Record<string, unknown>;
		/** The Field's Label, Description and Error, after the slider. */
		fieldLabel?: boolean;
		description?: boolean;
		error?: boolean;
		/** Sohedra's Form around everything, with these props and a submit button. */
		form?: Record<string, unknown>;
		/** A native `<form id="external-form">` before the slider, with a submit button. */
		externalForm?: Record<string, unknown>;
		/** Binds the value to a `$state` from `initial`, with a "Set externally" button setting 5. */
		binding?: boolean;
		initial?: number | number[];
	} = $props();

	// svelte-ignore state_referenced_locally
	let value = $state(initial);
</script>

{#snippet thumbList()}
	{#if showValue}
		<Slider.Indicator />
	{/if}
	{#each thumbs as spec, index (spec.key ?? index)}
		{#if spec.show !== false}
			<Slider.Thumb {...spec.props} />
		{/if}
	{/each}
{/snippet}

{#snippet content()}
	{#if sliderLabel !== undefined}
		<Slider.Label data-testid="label">{sliderLabel}</Slider.Label>
	{/if}
	{#if showValue}
		<Slider.Value data-testid="value" />
	{/if}
	<Slider.Control {...control}>
		{#if track}
			<Slider.Track>{@render thumbList()}</Slider.Track>
		{:else}
			{@render thumbList()}
		{/if}
	</Slider.Control>
{/snippet}

{#snippet slider()}
	{#if binding}
		<Slider.Root bind:value {...root}>{@render content()}</Slider.Root>
	{:else}
		<Slider.Root {...root}>{@render content()}</Slider.Root>
	{/if}
{/snippet}

{#snippet withField()}
	{#if field}
		<Field.Root {...field}>
			{@render slider()}
			{#if fieldLabel}
				<Field.Label data-testid="label" />
			{/if}
			{#if description}
				<Field.Description data-testid="description" />
			{/if}
			{#if error}
				<Field.Error data-testid="error" />
			{/if}
		</Field.Root>
	{:else}
		{@render slider()}
	{/if}
	{#if binding}
		<button type="button" onclick={() => (value = 5)}>Set externally</button>
	{/if}
{/snippet}

{#if externalForm}
	<form id="external-form" {...externalForm}>
		<button type="submit">Submit</button>
	</form>
{/if}
{#if form}
	<Form {...form}>
		{@render withField()}
		<button type="submit">submit</button>
	</Form>
{:else}
	{@render withField()}
{/if}
