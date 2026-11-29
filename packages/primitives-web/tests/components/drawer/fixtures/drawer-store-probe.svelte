<!-- DrawerSwipeArea.test.tsx's `StoreProbe`: hands the drawer's dialog store to the test. -->
<script lang="ts">
	import type { DialogStore } from "@sohedra/primitives-core/dialog";

	import { DialogRootContext } from "#lib/components/dialog/dialog-context.js";
	import type { WebTypes } from "#lib/foundation/kernel/index.js";

	let { onStore }: { onStore: (store: DialogStore<unknown, WebTypes>) => void } = $props();

	// svelte-ignore state_referenced_locally
	onStore(DialogRootContext.get("Drawer.Popup"));
</script>
