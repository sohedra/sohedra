<!-- A Menu.Root (`root` props) with a "Toggle" trigger, unless `trigger` is false, whose popup (`popup` props) holds an optional plain `<input aria-label="Start">` (`startInput`), then the… -->
<script lang="ts" module>
	export type FocusMenuItem = {
		kind?: "item" | "checkbox";
		text: string;
		props?: Record<string, unknown>;
		nativeButton?: boolean;
	};
</script>

<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	interface Props {
		root?: Record<string, unknown>;
		popup?: Record<string, unknown>;
		trigger?: boolean;
		startInput?: boolean;
		filter?: boolean;
		editor?: boolean;
		items?: FocusMenuItem[];
	}

	let {
		root = {},
		popup = {},
		trigger = true,
		startInput = false,
		filter = false,
		editor = false,
		items = [],
	}: Props = $props();
</script>

{#snippet item(spec: FocusMenuItem)}
	{#if spec.kind === "checkbox"}
		<Menu.CheckboxItem {...spec.props}>{spec.text}</Menu.CheckboxItem>
	{:else if spec.nativeButton}
		<Menu.Item nativeButton {...spec.props}>
			{#snippet render({ props })}
				<button type="button" {...props}>{spec.text}</button>
			{/snippet}
		</Menu.Item>
	{:else}
		<Menu.Item {...spec.props}>{spec.text}</Menu.Item>
	{/if}
{/snippet}

{#snippet menu()}
	<Menu.Root {...root}>
		{#if trigger}
			<Menu.Trigger>Toggle</Menu.Trigger>
		{/if}
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup {...popup}>
					{#if startInput}
						<input aria-label="Start" />
					{/if}
					{#if filter}
						<Menu.Input aria-label="Filter actions" />
						<Menu.List>
							{#each items as spec (spec.text)}{@render item(spec)}{/each}
						</Menu.List>
					{:else}
						{#each items as spec (spec.text)}{@render item(spec)}{/each}
					{/if}
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
{/snippet}

{#if filter}
	<Menu.FilterProvider>{@render menu()}</Menu.FilterProvider>
{:else}
	{@render menu()}
{/if}
{#if editor}
	<textarea aria-label="Editor"></textarea>
{/if}
