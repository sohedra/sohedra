<!--
  Three detached triggers 32px apart on one handle, in a Provider with `timeout={400}`, which the
  demo can't lay out: the cases move across the gaps.
-->
<script lang="ts">
	import { Tooltip } from "#lib/components/tooltip/index.js";

	const handle = Tooltip.createHandle();
</script>

<Tooltip.Provider timeout={400}>
	<div style="display: flex; gap: 32px">
		<Tooltip.Trigger {handle} delay={0}>Trigger 1</Tooltip.Trigger>
		<Tooltip.Trigger {handle} delay={0}>Trigger 2</Tooltip.Trigger>
		<Tooltip.Trigger {handle} delay={0}>Trigger 3</Tooltip.Trigger>
	</div>
	<Tooltip.Root {handle}>
		<Tooltip.Portal>
			<Tooltip.Positioner>
				<Tooltip.Popup data-testid="popup">Tooltip Content</Tooltip.Popup>
			</Tooltip.Positioner>
		</Tooltip.Portal>
	</Tooltip.Root>
</Tooltip.Provider>
