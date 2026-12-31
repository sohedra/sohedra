<script lang="ts">
	import { ContextMenu } from "@sohedra/primitives-lynx/context-menu";

	let last = $state("none");
	const card =
		"margin-top: 12px; height: 160px; padding: 20px; border-radius: 12px; background-color: #e0f2fe";
	const popup =
		"padding: 6px 0; border-radius: 12px; background-color: #ffffff; border: 1px solid #d4d4d4";
	const item = "padding: 12px 20px";
</script>

<text>{last}</text>
{#each ["First card", "Second card"] as name (name)}
	<ContextMenu.Root
		onOpenChange={(open, { reason }) =>
			(last = `${name} ${open ? "opened" : "closed"} by ${reason}`)
		}
	>
		<ContextMenu.Trigger style={card}><text>{name}: rest a finger on it</text></ContextMenu.Trigger>
		<ContextMenu.Portal>
			<ContextMenu.Backdrop style="background-color: rgba(0, 0, 0, 0.1)" />
			<ContextMenu.Positioner>
				<ContextMenu.Popup style={popup}>
					{#each ["Copy", "Share", "Delete"] as action (action)}
						<ContextMenu.Item label={action} style={item}><text>{action}</text></ContextMenu.Item>
					{/each}
				</ContextMenu.Popup>
			</ContextMenu.Positioner>
		</ContextMenu.Portal>
	</ContextMenu.Root>
{/each}
<view style="height: 700px" />
