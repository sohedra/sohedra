<!-- An open context menu anchored near the bottom of the viewport, asking to flip. -->
<script lang="ts">
	import { ContextMenu } from "#lib/components/context-menu/index.js";

	const viewportHeight = window.innerHeight;
	const anchor = {
		getBoundingClientRect: () =>
			DOMRect.fromRect({ width: 0, height: 0, x: 100, y: viewportHeight - 20 }),
	};
</script>

<div style="position: fixed; bottom: 0; left: 0; right: 0; height: 50px">
	<ContextMenu.Root open>
		<ContextMenu.Trigger data-testid="trigger">Surface</ContextMenu.Trigger>
		<ContextMenu.Portal>
			<ContextMenu.Positioner
				data-testid="positioner"
				collisionAvoidance={{ side: "flip" }}
				{anchor}
			>
				<ContextMenu.Popup data-testid="popup" style="width: 150px; height: 100px">
					<ContextMenu.Item>Action 1</ContextMenu.Item>
					<ContextMenu.Item>Action 2</ContextMenu.Item>
					<ContextMenu.Item>Action 3</ContextMenu.Item>
				</ContextMenu.Popup>
			</ContextMenu.Positioner>
		</ContextMenu.Portal>
	</ContextMenu.Root>
</div>
