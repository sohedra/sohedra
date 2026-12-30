<script lang="ts">
	import type { Snippet } from "svelte";

	import { Button, type ButtonProps } from "../../../../src/index.js";

	let { children, ...rest }: Omit<ButtonProps, "children"> & { children: Snippet } = $props();
</script>

<Button class="button" {...rest}><text>{@render children()}</text></Button>
