<!--
  A fieldset whose legend renders its own element, which the demo can't: with `id` set, the
  element's id; with `removeId`, an element that drops the id it is given.
-->
<script lang="ts">
	import { Fieldset } from "#lib/components/fieldset/index.js";

	let { id, removeId = false }: { id?: string; removeId?: boolean } = $props();
</script>

<Fieldset.Root>
	<Fieldset.Legend>
		{#snippet render({ props, children })}
			<div {...props} id={removeId ? undefined : (id ?? props.id)}>{@render children?.()}</div>
		{/snippet}
		Legend
	</Fieldset.Legend>
</Fieldset.Root>
