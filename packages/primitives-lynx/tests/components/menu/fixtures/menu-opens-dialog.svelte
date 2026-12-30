<script lang="ts">
	import { Button, Dialog, Popover } from "../../../../src/index.js";
	import type { MenuPageProps } from "../../../kit/kit-menu.js";
	import MenuPage from "./menu-page.svelte";

	let { ...props }: MenuPageProps = $props();

	let isAsking = $state(false);
</script>

<MenuPage
	{...props}
	parts={{ ...props.parts, onItemTap: (name) => (isAsking = name === "Delete") }}
/>
<Dialog.Root bind:open={isAsking}>
	<Dialog.Portal>
		<Dialog.Backdrop class="shade" />
		<Dialog.Popup class="dialog" data-testid="dialog">
			<Dialog.Title><text>Delete the file?</text></Dialog.Title>
			<Popover.Root>
				<Popover.Trigger data-testid="why"><text>Why?</text></Popover.Trigger>
				<Popover.Portal>
					<Popover.Positioner>
						<Popover.Popup data-testid="reason"><text>It takes room.</text></Popover.Popup>
					</Popover.Positioner>
				</Popover.Portal>
			</Popover.Root>
			<Dialog.Close data-testid="no"><text>No</text></Dialog.Close>
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>

<style>
	:global {
		.shade {
			background-color: rgba(0, 0, 0, 0.4);
		}
		.dialog {
			padding: 24px;
			border-radius: 16px;
			background-color: white;
		}
	}
</style>
