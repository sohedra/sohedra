<!--
  Reads the root store the parts render from, and calls `onCommit` each time an effect reading it
  runs: the count of times a part of the scroll area is brought up to date.
-->
<script lang="ts">
	import { ScrollAreaRootContext } from "#lib/components/scroll-area/scroll-area-context.js";

	let { onCommit }: { onCommit: () => void } = $props();

	const store = ScrollAreaRootContext.get("ScrollArea.Root");

	// Counts how often what the parts render from changes: the probe reads it like a part does.
	$effect(() => {
		void store.state;
		void store.cornerSize;
		void store.thumbSize;
		void store.hidden;
		void store.overflowEdges;
		onCommit();
	});
</script>
