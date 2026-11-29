<!-- An Accordion.Item whose render snippet reports every state it renders with to `spy`. -->
<script lang="ts">
	import { Accordion } from "#lib/components/accordion/index.js";

	let { spy }: { spy: (state: Accordion.Item.State) => void } = $props();
</script>

<Accordion.Root>
	<Accordion.Item>
		{#snippet render({ props, state, children })}
			{(spy(state), "")}
			<div {...props}>{@render children?.()}</div>
		{/snippet}
		<Accordion.Header>
			<Accordion.Trigger>Trigger</Accordion.Trigger>
		</Accordion.Header>
		<Accordion.Panel>Panel</Accordion.Panel>
	</Accordion.Item>
</Accordion.Root>
