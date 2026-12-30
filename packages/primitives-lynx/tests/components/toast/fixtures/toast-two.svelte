<script lang="ts">
	import { keepPage, Toast, type ToastManager } from "../../../../src/index.js";
	import ToastDrafts from "./toast-drafts.svelte";

	let { managers }: { managers: readonly (ToastManager | undefined)[] } = $props();
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	{#each ["first", "second"] as name, index (name)}
		<Toast.Provider toastManager={managers[index]} timeout={0}>
			<ToastDrafts {name} />
		</Toast.Provider>
	{/each}
</scroll-view>
