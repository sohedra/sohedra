<!--
  A meter whose label renders its own element, which the plain parts can't: with `id` set, the
  element's id; with `removeId`, an element that drops the id it is given.
-->
<script lang="ts">
	import { Meter } from "#lib/components/meter/index.js";

	let { id, removeId = false }: { id?: string; removeId?: boolean } = $props();
</script>

<Meter.Root value={50}>
	<Meter.Label>
		{#snippet render({ props, children })}
			<span {...props} id={removeId ? undefined : (id ?? props.id)}>{@render children?.()}</span>
		{/snippet}
		Battery
	</Meter.Label>
</Meter.Root>
