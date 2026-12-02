<!-- Places a part in a Root with a title, a description and an action; the Root ignores swipes. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Toast } from "#lib/components/toast/index.js";

	let { children }: { children: Snippet; partProps: Record<string, unknown> } = $props();

	const toast: Toast.Root.ToastObject = {
		id: "test",
		title: "title",
		description: "description",
		actionProps: { children: "action" },
	};
</script>

<Toast.Provider>
	<Toast.Viewport>
		<Toast.Root {toast} data-sohedra-swipe-ignore>{@render children()}</Toast.Root>
	</Toast.Viewport>
</Toast.Provider>
