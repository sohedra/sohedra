<!-- The Autocomplete tree most of the autocomplete tests render, configurable: Root > Input (outside the popup, or inside it with a Trigger) > Portal > Positioner > Popup > List > items (from… -->
<script lang="ts">
	import { Autocomplete } from "#lib/components/autocomplete/index.js";
	import { Input } from "#lib/components/input/index.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	interface ItemSpec {
		value: unknown;
		text: string;
		props?: Record<string, unknown>;
	}

	let {
		rootProps = {},
		items,
		rendered,
		label = (item: unknown) => String(item),
		inputProps = {},
		withInput = true,
		inputInside = false,
		fieldInput = false,
		withTrigger = false,
		triggerProps = {},
		withValue = false,
		withInputGroup = false,
		withClear = false,
		withPortal = true,
		positionerOnly = false,
		bareList = false,
		portalProps = {},
		popupProps = {},
		listProps = {},
		itemProps = {},
		withButton = false,
		outside,
		root = $bindable(),
	}: {
		rootProps?: Record<string, unknown>;
		items?: readonly unknown[];
		rendered?: (string | ItemSpec)[];
		label?: (item: unknown) => string;
		inputProps?: Record<string, unknown>;
		withInput?: boolean;
		inputInside?: boolean;
		fieldInput?: boolean;
		withTrigger?: boolean;
		triggerProps?: Record<string, unknown>;
		withValue?: boolean;
		withInputGroup?: boolean;
		withClear?: boolean;
		withPortal?: boolean;
		positionerOnly?: boolean;
		bareList?: boolean;
		portalProps?: Record<string, unknown>;
		popupProps?: Record<string, unknown>;
		listProps?: Record<string, unknown>;
		itemProps?: Record<string, unknown>;
		withButton?: boolean;
		outside?: string;
		root?: { close(): void; unmount(): void };
	} = $props();

	const specs = $derived(
		rendered?.map((entry) => (typeof entry === "string" ? { value: entry, text: entry } : entry)),
	);
</script>

{#snippet inputRender({ props }: RenderSnippetProps<unknown>)}
	<Input {...props} data-testid="input" />
{/snippet}

{#snippet input()}
	<Autocomplete.Input
		data-testid="input"
		render={fieldInput ? inputRender : undefined}
		{...inputProps}
	/>
{/snippet}

{#snippet trigger()}
	<Autocomplete.Trigger data-testid="trigger" {...triggerProps}
		>{#if withValue}<Autocomplete.Value />{/if}</Autocomplete.Trigger
	>
{/snippet}

{#snippet list()}
	<Autocomplete.List {...listProps}>
		{#if specs}
			{#each specs as spec, index (index)}
				<Autocomplete.Item value={spec.value} {...itemProps} {...spec.props}
					>{spec.text}</Autocomplete.Item
				>
			{/each}
		{:else}
			<Autocomplete.Collection>
				{#snippet children(entry: unknown)}
					<Autocomplete.Item value={entry} {...itemProps}>{label(entry)}</Autocomplete.Item>
				{/snippet}
			</Autocomplete.Collection>
		{/if}
	</Autocomplete.List>
{/snippet}

<Autocomplete.Root
	bind:this={root}
	{items}
	{...rootProps}
	bind:open={() => rootProps.open as boolean | undefined, () => {}}
	bind:value={() => rootProps.value as string | undefined, () => {}}
>
	{#if withInputGroup}
		<Autocomplete.InputGroup data-testid="group">
			{#if withInput && !inputInside}{@render input()}{/if}
			{#if withTrigger}{@render trigger()}{/if}
		</Autocomplete.InputGroup>
	{:else}
		{#if withInput && !inputInside}{@render input()}{/if}
		{#if withTrigger}{@render trigger()}{/if}
	{/if}
	{#if withClear}<Autocomplete.Clear data-testid="clear" />{/if}
	{#if bareList}
		{@render list()}
	{:else if withPortal}
		<Autocomplete.Portal {...portalProps}>
			{#if positionerOnly}
				<Autocomplete.Positioner />
			{:else}
				<Autocomplete.Positioner>
					<Autocomplete.Popup {...popupProps}>
						{#if withInput && inputInside}{@render input()}{/if}
						{@render list()}
					</Autocomplete.Popup>
				</Autocomplete.Positioner>
			{/if}
		</Autocomplete.Portal>
	{/if}
	<!-- svelte-ignore a11y_consider_explicit_label -->
	{#if withButton}<button data-testid="button"></button>{/if}
</Autocomplete.Root>
{#if outside}<button type="button" data-testid="outside">{outside}</button>{/if}
