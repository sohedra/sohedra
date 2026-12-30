<!-- A Part with props of its own, props that stay its own, and a user's. -->
<script lang="ts">
	import { Part, type PartUserProps } from "../../../../src/foundation/kernel/index.js";

	let {
		user = {},
		hidden = false,
		heard = [],
	}: { user?: PartUserProps<object>; hidden?: boolean; heard?: string[] } = $props();
</script>

<view data-testid="around">
	<Part
		state={{}}
		data-testid="part"
		accessibility-label="own"
		class="own"
		style="top: 1px; left: 1px"
		onlayoutchange={() => heard.push("own")}
		{user}
		after={{ "event-through": false, style: "left: 3px" }}
		{hidden}
	/>
</view>
