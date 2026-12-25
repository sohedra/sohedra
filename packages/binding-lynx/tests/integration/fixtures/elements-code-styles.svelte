<!--
	A box a test sets styles on from code: `keep` gets it as it is attached. `style` is Svelte's.
-->
<script lang="ts">
	import type { LynxElement } from "../../../src/background/index.ts";

	let { keep, style = "color: red;" }: { keep: (node: LynxElement) => void; style?: string } =
		$props();
</script>

<view class="box" {style} {@attach keep}><text>box</text></view>
