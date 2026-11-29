<!--
	The canonical Collapsible: a Root, a Trigger and a Panel. `mode`: the root's own state, `bound`
	(`bind:open`), `fixed` (a function binding that declines every write) or `external` (`open`
	toggled only by a separate button).
-->
<script lang="ts">
	import { Collapsible } from "#lib/components/collapsible/index.js";

	type FixtureProps = {
		mode?: "uncontrolled" | "bound" | "fixed" | "external";
		rootProps?: Record<string, unknown>;
		triggerProps?: Record<string, unknown>;
		panelProps?: Record<string, unknown>;
		triggerText?: string;
		panelText?: string;
		/** Whether the panel is rendered. */
		panelMounted?: boolean;
	};

	let {
		mode = "uncontrolled",
		rootProps = {},
		triggerProps = {},
		panelProps = {},
		triggerText = "",
		panelText = "This is panel content",
		panelMounted = true,
	}: FixtureProps = $props();

	let open = $state(false);
</script>

{#snippet parts()}
	<Collapsible.Trigger {...triggerProps}>{triggerText}</Collapsible.Trigger>
	{#if panelMounted}
		<Collapsible.Panel {...panelProps}>{panelText}</Collapsible.Panel>
	{/if}
{/snippet}

{#if mode === "bound"}
	<Collapsible.Root {...rootProps} bind:open>{@render parts()}</Collapsible.Root>
{:else if mode === "fixed"}
	<Collapsible.Root {...rootProps} bind:open={() => open, () => {}}
		>{@render parts()}</Collapsible.Root
	>
{:else if mode === "external"}
	<Collapsible.Root {...rootProps} {open}>{@render parts()}</Collapsible.Root>
	<button type="button" onclick={() => (open = !open)}>toggle</button>
{:else}
	<Collapsible.Root {...rootProps}>{@render parts()}</Collapsible.Root>
{/if}
