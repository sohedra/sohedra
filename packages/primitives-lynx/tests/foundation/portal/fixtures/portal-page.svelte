<!-- A page with a popup in its own layer, held in a view with the user's `style`. -->
<script lang="ts">
	import PortalPopup from "../../../../src/foundation/portal/portal-popup.svelte";

	let { style, mounted = true }: { style?: string; mounted?: boolean } = $props();
</script>

{#snippet children()}
	<view><text>Popup</text></view>
{/snippet}

<view>
	<PortalPopup
		popup={{ mounted, open: mounted }}
		state={{}}
		user={{ "data-testid": "holder", style, children }}
	/>
</view>
