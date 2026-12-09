<!--
  A 100px area whose viewport holds a `sibling` before the Content and a tall `descendant` inside it,
  which the demo can't: `contentClass` and `contentStyle` go on the Content, `section` renders it as
  a `<section>`, and `opt-in` a stylesheet that lets `.opt-in` inherit the y start variable.
-->
<script lang="ts">
	import { ScrollArea } from "#lib/components/scroll-area/index.js";

	let {
		contentClass,
		contentStyle,
		section = false,
	}: { contentClass?: string; contentStyle?: string; section?: boolean } = $props();
</script>

<!-- A stylesheet's opt-in, unlayered as a page's own CSS is. -->
<svelte:element this={"style"}>{".opt-in{--scroll-area-overflow-y-start:inherit}"}</svelte:element>

<ScrollArea.Root style="width: 100px; height: 100px">
	<ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%">
		<div data-testid="sibling"></div>
		{#if section}
			<ScrollArea.Content class={contentClass} style={contentStyle}>
				{#snippet render({ props, children })}
					<section {...props}>{@render children?.()}</section>
				{/snippet}
				<div data-testid="descendant" style="height: 1000px"></div>
			</ScrollArea.Content>
		{:else}
			<ScrollArea.Content class={contentClass} style={contentStyle}>
				<div data-testid="descendant" style="height: 1000px"></div>
			</ScrollArea.Content>
		{/if}
	</ScrollArea.Viewport>
</ScrollArea.Root>
