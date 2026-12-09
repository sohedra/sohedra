<!--
  A progress bar whose label renders its own element, which the plain parts can't: with `id` set,
  the element's id; with `removeId`, an element that drops the id it is given.
-->
<script lang="ts">
	import { Progress } from "#lib/components/progress/index.js";

	let { id, removeId = false }: { id?: string; removeId?: boolean } = $props();
</script>

<Progress.Root value={50}>
	<Progress.Label>
		{#snippet render({ props, children })}
			<span {...props} id={removeId ? undefined : (id ?? props.id)}>{@render children?.()}</span>
		{/snippet}
		Downloading
	</Progress.Label>
</Progress.Root>
