<!-- A context menu whose trigger area holds another context menu. -->
<script lang="ts">
	import { ContextMenu } from "#lib/components/context-menu/index.js";
</script>

<ContextMenu.Root>
	<ContextMenu.Trigger data-testid="outer-trigger">
		outer
		<ContextMenu.Root>
			<ContextMenu.Trigger>inner</ContextMenu.Trigger>
			<ContextMenu.Portal>
				<ContextMenu.Positioner>
					<ContextMenu.Popup data-testid="inner-menu" />
				</ContextMenu.Positioner>
			</ContextMenu.Portal>
		</ContextMenu.Root>
	</ContextMenu.Trigger>
	<ContextMenu.Portal>
		<ContextMenu.Positioner>
			<ContextMenu.Popup data-testid="outer-menu" />
		</ContextMenu.Positioner>
	</ContextMenu.Portal>
</ContextMenu.Root>
