<!-- A page with a popup in its own layer, held in a view with the user's `style`. -->
<script lang="ts">
	import { PortalPopup } from "../../../../src/foundation/portal/index.js";

	let { style }: { style?: string } = $props();
</script>

<view>
	<PortalPopup view={{ "data-testid": "holder", style }}
		><view><text>Popup</text></view></PortalPopup
	>
</view>
