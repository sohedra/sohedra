<!-- The `StoreProbe`: hands the enclosing menu's store (`useMenuRootContext().store`) out. -->
<script lang="ts">
	import type { MenuRootView } from "@sohedra/primitives-core/menu";

	import { MenuRootContext } from "#lib/components/menu/menu-context.js";
	import type { WebTypes } from "#lib/foundation/kernel/index.js";

	let { onStore }: { onStore: (store: MenuRootView<WebTypes>) => void } = $props();

	// svelte-ignore state_referenced_locally
	onStore(MenuRootContext.get("StoreProbe"));
</script>
