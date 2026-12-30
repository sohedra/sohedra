<script lang="ts">
	import { Dialog, keepPage, Menu, Popover, Select, Slider } from "../../../../src/index.js";

	let { hasControls = false }: { hasControls?: boolean } = $props();

	let days = $state(7);
</script>

{#snippet share()}
	<Popover.Root>
		<Popover.Trigger data-testid="trigger"><text>Share</text></Popover.Trigger>
		<Popover.Portal>
			<Popover.Positioner>
				<Popover.Popup class="popup" data-testid="popup">
					<text>Anyone with the link can read it.</text>
					{#if hasControls}
						<Select.Root defaultValue="Reader">
							<Select.Trigger data-testid="role"><Select.Value /></Select.Trigger>
							<Select.Portal>
								<Select.Positioner>
									<Select.Popup data-testid="roles">
										{#each ["Reader", "Editor"] as role (role)}
											<Select.Item value={role} data-testid={role}
												><Select.ItemText>{role}</Select.ItemText></Select.Item
											>
										{/each}
									</Select.Popup>
								</Select.Positioner>
							</Select.Portal>
						</Select.Root>
						<Menu.Root>
							<Menu.Trigger data-testid="more"><text>More</text></Menu.Trigger>
							<Menu.Portal>
								<Menu.Positioner>
									<Menu.Popup>
										<Menu.Item data-testid="Remove"><text>Remove</text></Menu.Item>
									</Menu.Popup>
								</Menu.Positioner>
							</Menu.Portal>
						</Menu.Root>
						<Slider.Root bind:value={days} max={30}>
							<Slider.Control>
								<Slider.Track><Slider.Thumb data-testid="days" /></Slider.Track>
							</Slider.Control>
						</Slider.Root>
						<text data-testid="days-value">{days}</text>
					{/if}
				</Popover.Popup>
			</Popover.Positioner>
		</Popover.Portal>
	</Popover.Root>
{/snippet}

<scroll-view data-testid="page" class="page" onlayoutchange={keepPage}>
	{#if hasControls}
		{@render share()}
	{:else}
		<Dialog.Root>
			<Dialog.Trigger data-testid="dialog-trigger"><text>Report</text></Dialog.Trigger>
			<Dialog.Portal>
				<Dialog.Backdrop />
				<Dialog.Popup class="popup" data-testid="dialog">
					<text>Report</text>
					{@render share()}
					<Dialog.Close><text>Done</text></Dialog.Close>
				</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
	{/if}
</scroll-view>

<style>
	:global {
		.page {
			width: 100vw;
			height: 100vh;
		}
		.popup {
			padding: 16px;
			background-color: white;
		}
	}
</style>
