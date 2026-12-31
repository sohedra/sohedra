<!--
  A menu whose popup scrolls, with a submenu after a long run of items: `Item 0` can be scrolled
  out of view while the submenu trigger is the highlighted item.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let { count = 12 }: { count?: number } = $props();
	// svelte-ignore state_referenced_locally
	const labels = Array.from({ length: count }, (_, index) => `Item ${index}`);
</script>

<Menu.Root open>
	<Menu.Trigger>Actions</Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup
				data-testid="parent-menu"
				style="max-height: 100px; overflow-y: auto; display: block"
			>
				{#each labels as label (label)}
					<Menu.Item style="display: block; height: 30px; box-sizing: border-box">
						{label}
					</Menu.Item>
				{/each}
				<Menu.SubmenuRoot orientation="horizontal">
					<Menu.SubmenuTrigger style="display: block; height: 30px; box-sizing: border-box">
						More
					</Menu.SubmenuTrigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup data-testid="submenu">
								<Menu.Item>Alpha</Menu.Item>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.SubmenuRoot>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
