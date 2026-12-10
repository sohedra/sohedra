<!--
  A thumb rendered through a render snippet with a child, in the short form (the element's
  attributes after `props`) or the long form (before them), which the demo's thumbs don't take.
-->
<script lang="ts">
	import { Slider } from "#lib/components/slider/index.js";

	let { form }: { form: "short" | "long" } = $props();
</script>

<Slider.Root defaultValue={50}>
	<Slider.Control>
		<Slider.Thumb>
			{#snippet render({ props, children })}
				{#if form === "short"}
					<div {...props} data-testid="thumb">{@render children?.()}</div>
				{:else}
					<div data-testid="thumb" {...props}>{@render children?.()}</div>
				{/if}
			{/snippet}
			<span data-testid="child"></span>
		</Slider.Thumb>
	</Slider.Control>
</Slider.Root>
