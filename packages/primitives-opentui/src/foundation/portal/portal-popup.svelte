<!--
  @component
  A layer above the app for what a Portal part holds, at the renderer's root.
-->
<script lang="ts">
	import { Portal } from "@sohedra/svelte-opentui";
	import type { Snippet } from "svelte";

	import { leaveFieldset } from "../form/index.js";

	let { children }: { children: Snippet } = $props();

	leaveFieldset();
</script>

<Portal>{@render children()}</Portal>
