<!--
  The canonical RadioGroup: a RadioGroup (`group`) of `radios`, each a Radio.Root sized for a real
  pointer and placed as its RadioSpec says, in a DirectionProvider (`direction`).
-->
<script lang="ts" module>
	import type { TextDirection } from "#lib/components/direction-provider/index.js";
	import type { FieldItemProps } from "#lib/components/field/index.js";
	import type { RadioIndicatorProps } from "#lib/components/radio/index.js";

	export type RadioSpec = {
		key?: string;
		/** `false` leaves the radio out. */
		show?: boolean;
		/** Radio.Root's props. */
		props?: Record<string, unknown>;
		/** A Field.Item around the radio, with these props. */
		item?: FieldItemProps | boolean;
		/** A Field.Label wrapping it or after it, or a native label wrapping it or `for` it. */
		label?: "field-wrapping" | "field-after" | "native-wrapping" | "native-for";
		labelText?: string;
		labelFor?: string;
		/** A Field.Description (`data-testid="description"`) after it. */
		description?: string;
		/** A Radio.Indicator with these props. */
		indicator?: RadioIndicatorProps;
		/** Rendered through a `<button>`, alone or inside a `<label>` of `labelText`. */
		render?: "button" | "label-button";
		/** A container the radio moves into. */
		portal?: HTMLElement;
	};

	export type RadioGroupDemoProps = {
		group?: Record<string, unknown>;
		/** The DirectionProvider's direction. */
		direction?: TextDirection;
		radios?: RadioSpec[];
		/** Binds the group's `value` to a `$state` starting at `initial` (`getValue()` reads it). */
		binding?: boolean;
		initial?: unknown;
		/** A bound value whose setter declines every change. */
		fixedValue?: unknown;
		/** A button per entry, its key as text, that sets the bound value to the entry's value. */
		setters?: Record<string, unknown>;
		/** Binds `inputRef` through a function binding (`getInputRef()` reads it). */
		inputRef?: boolean;
		/** Called with every value the `inputRef` binding receives. */
		onInputRef?: (input: HTMLInputElement | null | undefined) => void;
		/** Wraps the radios in a `<div>` with this click handler. */
		onParentClick?: (event: MouseEvent) => void;
		/** A text input inside the group, after the radios. */
		innerInput?: boolean;
		/** Text inputs before and after the group, which Tab reaches in every engine (WebKit's skips buttons). */
		outside?: boolean;
	};
</script>

<script lang="ts">
	import { DirectionProvider } from "#lib/components/direction-provider/index.js";
	import { Field } from "#lib/components/field/index.js";
	import { RadioGroup } from "#lib/components/radio-group/index.js";
	import { Radio } from "#lib/components/radio/index.js";

	let {
		group = {},
		direction = "ltr",
		radios = [],
		binding = false,
		initial,
		fixedValue,
		setters = {},
		inputRef: bindInputRef = false,
		onInputRef,
		onParentClick,
		innerInput = false,
		outside = false,
	}: RadioGroupDemoProps = $props();

	const SIZED = "display: inline-block; width: 16px; height: 16px";

	// svelte-ignore state_referenced_locally
	let value = $state(initial);
	let inputRef: HTMLInputElement | null = $state(null);

	export function getValue() {
		return value;
	}

	export function getInputRef() {
		return inputRef;
	}

	const readInputRef = () => inputRef;
	const writeInputRef = (input: HTMLInputElement | null | undefined) => {
		inputRef = input ?? null;
		onInputRef?.(input);
	};

	const portal = (container: HTMLElement | undefined) => (element: HTMLElement) => {
		container?.append(element);
	};
</script>

{#snippet radio(spec: RadioSpec)}
	{#if spec.render === "button"}
		<Radio.Root nativeButton value={undefined} {...spec.props}>
			{#snippet render({ props })}
				<button {...props}></button>
			{/snippet}
		</Radio.Root>
	{:else if spec.render === "label-button"}
		<Radio.Root nativeButton value={undefined} {...spec.props}>
			{#snippet render({ props })}
				<label>
					<button {...props} data-testid={spec.props?.["data-testid"] as string}></button>
					<span>{spec.labelText}</span>
				</label>
			{/snippet}
		</Radio.Root>
	{:else}
		<Radio.Root value={undefined} style={SIZED} {...spec.props}>
			{#if spec.indicator}
				<Radio.Indicator {...spec.indicator} />
			{/if}
		</Radio.Root>
	{/if}
{/snippet}

{#snippet labelled(spec: RadioSpec)}
	{#if spec.label === "field-wrapping"}
		<Field.Label data-testid="label">
			{@render radio(spec)}
			{spec.labelText}
		</Field.Label>
	{:else if spec.label === "field-after"}
		{@render radio(spec)}
		<Field.Label data-testid="label">{spec.labelText}</Field.Label>
	{:else if spec.label === "native-wrapping"}
		<label data-testid="label">
			{@render radio(spec)}
			{spec.labelText}
		</label>
	{:else if spec.label === "native-for"}
		<div>
			<label data-testid="label" for={spec.labelFor}>{spec.labelText}</label>
			{@render radio(spec)}
		</div>
	{:else}
		{@render radio(spec)}
	{/if}
	{#if spec.description !== undefined}
		<Field.Description data-testid="description">{spec.description}</Field.Description>
	{/if}
{/snippet}

{#snippet entry(spec: RadioSpec)}
	{#if spec.item}
		<Field.Item {...spec.item === true ? {} : spec.item}>{@render labelled(spec)}</Field.Item>
	{:else}
		{@render labelled(spec)}
	{/if}
{/snippet}

{#snippet entries()}
	{#each radios as spec, index (spec.key ?? index)}
		{#if spec.show !== false}
			{#if spec.portal}
				<div {@attach portal(spec.portal)}>{@render entry(spec)}</div>
			{:else}
				{@render entry(spec)}
			{/if}
		{/if}
	{/each}
{/snippet}

{#snippet content()}
	{#if onParentClick}
		<div role="presentation" onclick={onParentClick}>{@render entries()}</div>
	{:else}
		{@render entries()}
	{/if}
	{#if innerInput}
		<input data-testid="inner-input" aria-label="Other" />
	{/if}
{/snippet}

{#if outside}
	<input data-testid="before" aria-label="Before" />
{/if}
<DirectionProvider {direction}>
	{#if fixedValue !== undefined}
		<RadioGroup bind:value={() => fixedValue, () => {}} {...group}>{@render content()}</RadioGroup>
	{:else if binding && bindInputRef}
		<RadioGroup bind:value bind:inputRef={readInputRef, writeInputRef} {...group}>
			{@render content()}
		</RadioGroup>
	{:else if binding}
		<RadioGroup bind:value {...group}>{@render content()}</RadioGroup>
	{:else if bindInputRef}
		<RadioGroup bind:inputRef={readInputRef, writeInputRef} {...group}>
			{@render content()}
		</RadioGroup>
	{:else}
		<RadioGroup {...group}>{@render content()}</RadioGroup>
	{/if}
</DirectionProvider>
{#if outside}
	<input data-testid="after" aria-label="Outside" />
{/if}
{#each Object.entries(setters) as [text, next] (text)}
	<button type="button" onclick={() => (value = next)}>{text}</button>
{/each}
