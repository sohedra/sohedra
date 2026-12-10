<!-- A Toast.Provider around toast-manager-dialog-contents. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	import ManagerDialogContents from "./toast-manager-dialog-contents.svelte";

	let { variant }: { variant: "toggle" | "high-priority" } = $props();
</script>

<Toast.Provider>
	<ManagerDialogContents {variant} />
</Toast.Provider>
