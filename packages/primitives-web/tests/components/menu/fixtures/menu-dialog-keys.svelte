<!--
  An open dialog holding an "Editor" textarea, either under a Menu.Root with no open menu
  (`scenario: "under-root"`) or non-modal inside an open submenu of an open menu ("in-submenu").
-->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";
	import { Menu } from "#lib/components/menu/index.js";

	let { scenario }: { scenario: "under-root" | "in-submenu" } = $props();
</script>

{#snippet editor()}
	<Dialog.Portal>
		<!-- Positioned, as an app's dialog is, so it paints over the modal dialog's internal backdrop. -->
		<Dialog.Viewport style="position: relative">
			<Dialog.Popup>
				<textarea aria-label="Editor"></textarea>
			</Dialog.Popup>
		</Dialog.Viewport>
	</Dialog.Portal>
{/snippet}

{#if scenario === "under-root"}
	<Menu.Root>
		<Dialog.Root open>{@render editor()}</Dialog.Root>
	</Menu.Root>
{:else}
	<Menu.Root open>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.SubmenuRoot defaultOpen>
						<Menu.SubmenuTrigger>More</Menu.SubmenuTrigger>
						<Menu.Portal>
							<Menu.Positioner>
								<Menu.Popup>
									<Menu.Item>Item</Menu.Item>
									<Dialog.Root open modal={false}>{@render editor()}</Dialog.Root>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.SubmenuRoot>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
{/if}
