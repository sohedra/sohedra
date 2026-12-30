<!--
  The canonical OTPField: a Root (every other prop, `length` six unless given) with one Input per
  slot, and what the cases put around it (see each prop).
-->
<script lang="ts" module>
	/** One slot: the props its Input gets, a key for the keyed list, and `show: false` to unmount it. */
	export type SlotSpec = {
		key?: string;
		show?: boolean;
		props?: Record<string, unknown>;
	};
</script>

<script lang="ts">
	import { DirectionProvider } from "#lib/components/direction-provider/index.js";
	import { OTPField } from "#lib/components/otp-field/index.js";
	import type { OTPFieldRootProps } from "#lib/components/otp-field/otp-field-types.js";

	let {
		length = 6,
		slots,
		groups = false,
		rtl = false,
		nativeLabel,
		spanLabel,
		inside,
		outside,
		onWrapperKeyDown,
		...rootProps
	}: Partial<OTPFieldRootProps> &
		Record<string, unknown> & {
			/** Each slot's own props, or `show: false` to leave it out. */
			slots?: SlotSpec[];
			/** Splits the slots in two groups around a Separator. */
			groups?: boolean;
			/** Puts everything in a right-to-left DirectionProvider. */
			rtl?: boolean;
			/** A `<label for={id}>` before the field. */
			nativeLabel?: string;
			/** A `<span id="label-id">` before the field. */
			spanLabel?: string;
			/** A button in the field, after its slots. */
			inside?: string;
			/** A button after the field, which Tab reaches in every engine. */
			outside?: string;
			/** A wrapping element listening to `keydown`. */
			onWrapperKeyDown?: (event: KeyboardEvent) => void;
		} = $props();

	const specs = $derived(slots ?? Array.from({ length }, () => ({}) as SlotSpec));
</script>

{#snippet slot(spec: SlotSpec)}
	{#if spec.show !== false}
		<OTPField.Input {...spec.props} />
	{/if}
{/snippet}

{#snippet otp()}
	<OTPField.Root {length} {...rootProps}>
		{#if groups}
			<div data-testid="first-group">
				{#each specs.slice(0, 3) as spec, index (spec.key ?? index)}
					{@render slot(spec)}
				{/each}
			</div>
			<OTPField.Separator>-</OTPField.Separator>
			<div data-testid="second-group">
				{#each specs.slice(3) as spec, index (spec.key ?? index)}
					{@render slot(spec)}
				{/each}
			</div>
		{:else}
			{#each specs as spec, index (spec.key ?? index)}
				{@render slot(spec)}
			{/each}
		{/if}
		{#if inside !== undefined}
			<button type="button" tabindex="0">{inside}</button>
		{/if}
	</OTPField.Root>
{/snippet}

{#snippet content()}
	{#if nativeLabel !== undefined}
		<label for={rootProps.id as string}>{nativeLabel}</label>
	{/if}
	{#if spanLabel !== undefined}
		<span id="label-id">{spanLabel}</span>
	{/if}
	{#if onWrapperKeyDown}
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div onkeydown={onWrapperKeyDown}>{@render otp()}</div>
	{:else}
		{@render otp()}
	{/if}
	{#if outside !== undefined}
		<!-- `tabindex="0"`: WebKit's Tab skips a button without one. -->
		<button type="button" tabindex="0">{outside}</button>
	{/if}
{/snippet}

{#if rtl}
	<DirectionProvider direction="rtl">{@render content()}</DirectionProvider>
{:else}
	{@render content()}
{/if}
