<!--
	ToggleGroup (`group` props) of `toggles` (each a Toggle's props and text), optionally in a
	DirectionProvider (`direction`) or a Toolbar.Root and Toolbar.Group (`toolbar`).
-->
<script lang="ts" module>
	export type ToggleSpec = Record<string, unknown> & { text?: string };
</script>

<script lang="ts">
	import { DirectionProvider } from "#lib/components/direction-provider/index.js";
	import { ToggleGroup } from "#lib/components/toggle-group/index.js";
	import { Toggle } from "#lib/components/toggle/index.js";
	import { Toolbar } from "#lib/components/toolbar/index.js";

	interface Props {
		group?: Record<string, unknown>;
		toggles?: ToggleSpec[];
		direction?: "ltr" | "rtl";
		toolbar?: boolean;
	}

	let {
		group = {},
		toggles = [{ value: "one" }, { value: "two" }],
		direction,
		toolbar = false,
	}: Props = $props();
</script>

{#snippet toggleGroup()}
	<ToggleGroup {...group}>
		{#each toggles as { text, ...toggle }, i (i)}
			<Toggle {...toggle}>{text}</Toggle>
		{/each}
	</ToggleGroup>
{/snippet}

{#snippet content()}
	{#if toolbar}
		<Toolbar.Root>
			<Toolbar.Group>{@render toggleGroup()}</Toolbar.Group>
		</Toolbar.Root>
	{:else}
		{@render toggleGroup()}
	{/if}
{/snippet}

{#if direction}
	<DirectionProvider {direction}>{@render content()}</DirectionProvider>
{:else}
	{@render content()}
{/if}
