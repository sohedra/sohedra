<!--
  A slider whose label renders its own element, which the other fixtures can't: with `id` set, the
  element's id; with `removeId`, an element that drops the id it is given.
-->
<script lang="ts">
	import { Slider } from "#lib/components/slider/index.js";

	let { id, removeId = false }: { id?: string; removeId?: boolean } = $props();
</script>

<Slider.Root defaultValue={50}>
	<Slider.Label>
		{#snippet render({ props, children })}
			<div {...props} id={removeId ? undefined : (id ?? props.id)}>{@render children?.()}</div>
		{/snippet}
		Volume
	</Slider.Label>
	<Slider.Control>
		<Slider.Thumb />
	</Slider.Control>
</Slider.Root>
