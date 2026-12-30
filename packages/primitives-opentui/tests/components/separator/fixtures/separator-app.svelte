<script lang="ts">
	import { Button, Separator, type SeparatorProps } from "../../../../src/index.js";

	let { orientation }: { log?: string[]; orientation?: SeparatorProps["orientation"] } = $props();
</script>

<box id="page" flexDirection={orientation === "vertical" ? "row" : "column"} width={20}>
	<Button id="blog"><text>Blog</text></Button>
	<Separator id="line" {orientation}>
		{#snippet children({ state })}
			<text>{state.orientation === "horizontal" ? "-".repeat(20) : " | "}</text>
		{/snippet}
	</Separator>
	<Button id="docs"><text>Docs</text></Button>
</box>
