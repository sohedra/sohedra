<!--
  Slider.Label in a Field, with an unrelated range input in the control and a thumb (or none), for
  what the demo can't hold. `labelPortal` moves the label into that container.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { Slider } from "#lib/components/slider/index.js";

	let {
		unrelated = false,
		thumb = true,
		labelPortal,
	}: { unrelated?: boolean; thumb?: boolean; labelPortal?: HTMLElement } = $props();

	const portal = (container: HTMLElement) => (element: HTMLElement) => {
		container.append(element);
		return () => element.remove();
	};
</script>

<Field.Root>
	<Slider.Root defaultValue={50}>
		{#if labelPortal}
			<div {@attach portal(labelPortal)}>
				<Slider.Label data-testid="label">Volume</Slider.Label>
			</div>
		{:else}
			<Slider.Label data-testid="label">Volume</Slider.Label>
		{/if}
		<Slider.Control>
			{#if unrelated}
				<input aria-label="Unrelated range" type="range" />
			{/if}
			{#if thumb}
				<Slider.Thumb />
			{/if}
		</Slider.Control>
	</Slider.Root>
</Field.Root>
