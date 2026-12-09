<!--
  The MenuPopup arrow-key trees: a menu ("Open" trigger) whose popup starts with custom
  focusable content (a "Custom" button, or a "Profile" link) before three items.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let { content }: { content: "button" | "link" } = $props();
</script>

<Menu.Root>
	<Menu.Trigger>Open</Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				{#if content === "button"}
					<button type="button">Custom</button>
				{:else}
					<a href="#profile">Profile</a>
				{/if}
				<Menu.Item>One</Menu.Item>
				<Menu.Item>Two</Menu.Item>
				<Menu.Item>Three</Menu.Item>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
