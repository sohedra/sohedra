<!-- A page with a popup in its own layer, held in a view with the user's `style`. -->
<script lang="ts">
	import { PortalPopup } from "../../../../src/foundation/portal/index.js";

	let { style }: { style?: string } = $props();
</script>

{#snippet children()}<view><text>Popup</text></view>{/snippet}

<view>
	<PortalPopup state={{}} user={{ "data-testid": "holder", style, children }} />
</view>
