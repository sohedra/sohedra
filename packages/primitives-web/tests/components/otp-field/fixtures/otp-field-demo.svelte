<!--
  The canonical OTPField: a Root (every other prop, `length` six unless given) with one Input per
  slot. `slots` gives each slot's own props, or leaves it out (`show: false`); `groups` splits the
  slots in two groups around a Separator; `rtl` puts everything in a right-to-left
  DirectionProvider; `nativeLabel` and `spanLabel` add a `<label for={id}>` and a
  `<span id="label-id">` before the field; `outside` a button after it; `onWrapperKeyDown` a
  wrapping element listening to `keydown`.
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
		outside,
		onWrapperKeyDown,
		...rootProps
	}: Partial<OTPFieldRootProps> &
		Record<string, unknown> & {
			slots?: SlotSpec[];
			groups?: boolean;
			rtl?: boolean;
			nativeLabel?: string;
			spanLabel?: string;
			outside?: string;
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
		<button type="button">{outside}</button>
	{/if}
{/snippet}

{#if rtl}
	<DirectionProvider direction="rtl">{@render content()}</DirectionProvider>
{:else}
	{@render content()}
{/if}
