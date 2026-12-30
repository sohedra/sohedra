<!-- The app's own button: a box of its own style around what it says. -->
<script lang="ts">
	import type { OpenTUIElements } from "@sohedra/svelte-opentui/elements";
	import type { Snippet } from "svelte";

	let { children, ...rest }: OpenTUIElements["box"] & { children?: Snippet } = $props();
</script>

<box backgroundColor="blue" paddingX={1} {...rest}>{@render children?.()}</box>
