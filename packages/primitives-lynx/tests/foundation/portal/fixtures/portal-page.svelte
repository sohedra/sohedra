<!-- A page with a popup in its own layer, held in a view with the user's `style`. -->
<script lang="ts">
	import { PortalPopup } from "../../../../src/foundation/portal/index.js";
</script>

<view id="page">
	<PortalPopup view={{ id: "holder", style: "padding: 4px" }}
		><view id="popup"><text>Popup</text></view></PortalPopup
	>
</view>
