<script lang="ts">
	import type { LynxElement } from "@sohedra/svelte-lynx";

	let { selector }: { selector: string } = $props();

	let list: LynxElement | null = $state.raw(null);
	let found = $state("");

	async function search() {
		try {
			found = String((await list!.querySelectorAll(selector)).length);
		} catch (error) {
			found = String(error);
		}
	}
</script>

<view class="list" bind:this={list}>
	<view class="row"><text>One</text></view>
	<view class="row"><text>Two</text></view>
</view>
<view data-testid="search" ontap={search}></view>
<text data-testid="found">{found}</text>
