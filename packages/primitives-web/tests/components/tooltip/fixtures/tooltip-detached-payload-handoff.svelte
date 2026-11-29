<!--
  Triggers inside the Root, each with its own DOM id and payload, which the demo's triggers don't carry.
  Two triggers inside a Root with payloads; the second renders its own `<button id="custom-button">`
  through a `render` snippet.
-->
<script lang="ts">
	import { Tooltip } from "#lib/components/tooltip/index.js";
</script>

<Tooltip.Root>
	{#snippet children({ payload }: { payload: number | undefined })}
		<Tooltip.Trigger payload={1} delay={0} closeDelay={0} style="pointer-events: none"
			>Trigger 1</Tooltip.Trigger
		>
		<Tooltip.Trigger payload={2} delay={0} closeDelay={0} style="pointer-events: none">
			{#snippet render({ props, children })}
				<button {...props} id="custom-button" type="button">{@render children?.()}</button>
			{/snippet}
			Trigger 2
		</Tooltip.Trigger>

		<Tooltip.Portal>
			<Tooltip.Positioner>
				<Tooltip.Popup>
					<span data-testid="content">{payload}</span>
				</Tooltip.Popup>
			</Tooltip.Positioner>
		</Tooltip.Portal>
	{/snippet}
</Tooltip.Root>
