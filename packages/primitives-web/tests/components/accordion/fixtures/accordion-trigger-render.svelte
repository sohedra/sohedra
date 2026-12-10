<!--
  An open item whose trigger renders its own element, which the demo can't: with `id` set, the
  element's id; with `removeId`, an element that drops the id it is given.
-->
<script lang="ts">
	import { Accordion } from "#lib/components/accordion/index.js";

	let { id, removeId = false }: { id?: string; removeId?: boolean } = $props();
</script>

<Accordion.Root defaultValue={["one"]}>
	<Accordion.Item value="one">
		<Accordion.Header>
			<Accordion.Trigger>
				{#snippet render({ props, children })}
					<button {...props} id={removeId ? undefined : (id ?? props.id)}>
						{@render children?.()}
					</button>
				{/snippet}
				Trigger
			</Accordion.Trigger>
		</Accordion.Header>
		<Accordion.Panel>Panel</Accordion.Panel>
	</Accordion.Item>
</Accordion.Root>
