<!--
	A tooltip in a Toolbar whose trigger renders, through its `render` snippet, a disabled
	Toolbar.Button with the test id `trigger`. The demo renders no toolbar.
-->
<script lang="ts">
	import { Toolbar } from "#lib/components/toolbar/index.js";
	import { Tooltip } from "#lib/components/tooltip/index.js";
</script>

<Toolbar.Root>
	<Tooltip.Root>
		<Tooltip.Trigger delay={20}>
			Push
			{#snippet render({ props, children })}
				<Toolbar.Button {...props} disabled data-testid="trigger"
					>{@render children?.()}</Toolbar.Button
				>
			{/snippet}
		</Tooltip.Trigger>
		<Tooltip.Portal>
			<Tooltip.Positioner>
				<Tooltip.Popup data-testid="popup">Nothing to push</Tooltip.Popup>
			</Tooltip.Positioner>
		</Tooltip.Portal>
	</Tooltip.Root>
</Toolbar.Root>
