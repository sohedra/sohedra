<!--
	Elements a test asks Lynx about: `keep` gets each one as it is attached, and `mounting` the
	list while the page mounts. Callbacks, since props become state, which wraps an object given.
-->
<script lang="ts">
	import type { ElementNode } from "../../../src/elements/element-node.bts.ts";

	let {
		keep,
		mounting = () => {},
		rows = ["a", "b"],
		extra = true,
		flat,
	}: {
		keep: (name: string, node: ElementNode) => void;
		mounting?: (node: ElementNode) => void;
		rows?: string[];
		extra?: boolean;
		flat?: boolean;
	} = $props();
</script>

<scroll-view class="list" {@attach (node: ElementNode) => keep("list", node)} {@attach mounting}>
	{#each rows as row (row)}<text class="row">{row}</text>{/each}
</scroll-view>
<view flatten={flat} {@attach (node: ElementNode) => keep("plain", node)}></view>
{#if extra}
	<view class="extra" style="color: red;" {@attach (node: ElementNode) => keep("extra", node)}
	></view>
{/if}
