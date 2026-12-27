<script lang="ts">
	import SelectPage, { type PageApi } from "./select-page.svelte";

	let { account = "home" }: { account?: string } = $props();

	const api: PageApi = {};
	// Another account closes what is open.
	$effect(() => {
		void account;
		api.root?.close();
	});
</script>

<SelectPage {api} />
