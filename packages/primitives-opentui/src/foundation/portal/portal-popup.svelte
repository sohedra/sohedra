<!--
  @component
  A layer above the app for one popup, as a portal is on the web: mounted at the renderer's root,
  after everything the app drew, it draws the popup's snippet.
-->
<script lang="ts">
	import type { Snippet } from "svelte";

	let { children }: { children: Snippet } = $props();
</script>

{@render children()}
