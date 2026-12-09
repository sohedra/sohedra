<!--
  A tab that renders its own element, which the demo can't: with `id` set, the element's id; with
  `removeId`, an element that drops the id it is given.
-->
<script lang="ts">
	import { Tabs } from "#lib/components/tabs/index.js";

	let { id, removeId = false }: { id?: string; removeId?: boolean } = $props();
</script>

<Tabs.Root defaultValue="one">
	<Tabs.List>
		<Tabs.Tab value="one">
			{#snippet render({ props, children })}
				<button {...props} id={removeId ? undefined : (id ?? props.id)}>
					{@render children?.()}
				</button>
			{/snippet}
			Tab
		</Tabs.Tab>
	</Tabs.List>
	<Tabs.Panel value="one">Panel</Tabs.Panel>
</Tabs.Root>
