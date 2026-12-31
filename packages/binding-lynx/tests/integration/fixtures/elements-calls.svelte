<!--
	Elements a test asks Lynx about: `keep` gets each one as it is attached, and `mounting` the
	list while the page mounts. Callbacks, since props become state, which wraps an object given.
-->
<script lang="ts">
	import type { LynxElement } from "../../../src/background/index.ts";

	let {
		keep,
		mounting = () => {},
		rows = ["a", "b"],
		extra = true,
		flat,
	}: {
		keep: (name: string, node: LynxElement) => void;
		mounting?: (node: LynxElement) => void;
		rows?: string[];
		extra?: boolean;
		flat?: boolean;
	} = $props();
</script>

<scroll-view class="list" {@attach (node: LynxElement) => keep("list", node)} {@attach mounting}>
	{#each rows as row (row)}
		<text class="row" {@attach (node: LynxElement) => keep(`row ${row}`, node)}>{row}</text>
	{/each}
</scroll-view>
<view flatten={flat} {@attach (node: LynxElement) => keep("plain", node)}></view>
{#if extra}
	<view
		class="extra"
		style="color: red;"
		{@attach (node: LynxElement) => keep("extra", node)}
	></view>
{/if}
