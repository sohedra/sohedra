<!-- The id the tabs' store has for the tab with the value `one`. -->
<script lang="ts">
	import { TabsRootContext } from "../../../../src/components/tabs/tabs-context.js";

	const tabs = TabsRootContext.get("ids");
</script>

<text data-testid="ids">{tabs.tabIdFor("one")}</text>
