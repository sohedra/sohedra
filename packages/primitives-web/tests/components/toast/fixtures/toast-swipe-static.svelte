<!-- One Toast.Root for a fixed toast, swipeable up; with `ignore`, its content carries a swipe-ignore attribute. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	let { ignore }: { ignore?: "data-sohedra-swipe-ignore" | "data-swipe-ignore" } = $props();

	const toast: Toast.Root.ToastObject = { id: "test", title: "Toast title" };
</script>

<Toast.Provider>
	<Toast.Viewport>
		<Toast.Root {toast} data-testid="toast-root" swipeDirection="up">
			{#if ignore}
				<div {...{ [ignore]: "" }} data-testid="ignore-target">Ignore swipe</div>
			{:else}
				<Toast.Title>{toast.title}</Toast.Title>
			{/if}
		</Toast.Root>
	</Toast.Viewport>
</Toast.Provider>
