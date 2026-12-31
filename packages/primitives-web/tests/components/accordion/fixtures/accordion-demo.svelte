<!--
	The canonical Accordion: one Item (Header, Trigger, Panel) per entry of `items`. `mode`: the
	root's own value, `prop` (`value` given), `bound` (`bind:value`) or `fixed` (a function binding
	that declines every write).
-->
<script lang="ts">
	import { Accordion } from "#lib/components/accordion/index.js";

	type ItemSpec = {
		itemProps?: Record<string, unknown>;
		headerProps?: Record<string, unknown>;
		triggerProps?: Record<string, unknown>;
		panelProps?: Record<string, unknown>;
		/** The trigger's text; `false` leaves the trigger out. */
		trigger?: string | false;
		/** The panel's text; `false` leaves the panel out. */
		panel?: string | false;
		/** Renders the trigger as a `<span>` (with `nativeButton={false}`). */
		span?: boolean;
	};

	type FixtureProps = {
		mode?: "uncontrolled" | "prop" | "bound" | "fixed";
		rootProps?: Record<string, unknown>;
		items?: ItemSpec[];
		value?: unknown[];
	};

	let {
		mode = "uncontrolled",
		rootProps = {},
		items = [{}],
		value = $bindable([]),
	}: FixtureProps = $props();

	export function getValue() {
		return value;
	}
</script>

{#snippet parts()}
	{#each items as item, index (index)}
		<Accordion.Item {...item.itemProps}>
			<Accordion.Header {...item.headerProps}>
				{#if item.trigger !== false}
					{#if item.span}
						<Accordion.Trigger nativeButton={false} {...item.triggerProps}>
							{#snippet render({ props, children })}
								<span {...props}>{@render children?.()}</span>
							{/snippet}
							{item.trigger ?? `Trigger ${index + 1}`}
						</Accordion.Trigger>
					{:else}
						<Accordion.Trigger {...item.triggerProps}>
							{item.trigger ?? `Trigger ${index + 1}`}
						</Accordion.Trigger>
					{/if}
				{/if}
			</Accordion.Header>
			{#if item.panel !== false}
				<Accordion.Panel {...item.panelProps}>
					{item.panel ?? `Panel contents ${index + 1}`}
				</Accordion.Panel>
			{/if}
		</Accordion.Item>
	{/each}
{/snippet}

{#if mode === "prop"}
	<Accordion.Root {...rootProps} {value}>{@render parts()}</Accordion.Root>
{:else if mode === "bound"}
	<Accordion.Root {...rootProps} bind:value>{@render parts()}</Accordion.Root>
{:else if mode === "fixed"}
	<Accordion.Root {...rootProps} bind:value={() => value, () => {}}>
		{@render parts()}
	</Accordion.Root>
{:else}
	<Accordion.Root {...rootProps}>{@render parts()}</Accordion.Root>
{/if}
