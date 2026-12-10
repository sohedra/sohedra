<!--
  A tooltip as a page has it: an icon button in the main landmark under its heading, named "Bold"
  and described by a tooltip with an Arrow and a Viewport, under a Provider. The trigger carries
  `data-testid="trigger"` for the server HTML, where no role can find it.
-->
<script lang="ts">
	import { Tooltip } from "#lib/components/tooltip/index.js";

	let { open = false }: { open?: boolean } = $props();
</script>

<main>
	<h1>Editor</h1>
	<Tooltip.Provider>
		<Tooltip.Root defaultOpen={open}>
			<Tooltip.Trigger aria-label="Bold" delay={0} data-testid="trigger"
				><b aria-hidden="true">B</b></Tooltip.Trigger
			>
			<Tooltip.Portal>
				<Tooltip.Positioner>
					<Tooltip.Popup>
						<Tooltip.Arrow />
						<Tooltip.Viewport>Make the selection bold</Tooltip.Viewport>
					</Tooltip.Popup>
				</Tooltip.Positioner>
			</Tooltip.Portal>
		</Tooltip.Root>
	</Tooltip.Provider>
</main>
