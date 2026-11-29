<!-- The Accordion.Root (and, unless `root` only, Accordion.Item) a conformance part is placed
	within: the item open as the part's props say, else open by default. -->
<script lang="ts">
	import { Accordion } from "#lib/components/accordion/index.js";

	import type { ConformanceWrapperProps } from "../../../conformance/conformance-setup.js";

	let {
		children,
		partProps,
		root = false,
	}: ConformanceWrapperProps & { root?: boolean } = $props();

	const open = $derived(partProps.open as boolean | undefined);
	const value = $derived(open === undefined ? undefined : open ? ["item"] : []);
</script>

{#if root}
	<Accordion.Root {value} defaultValue={["item"]}>{@render children()}</Accordion.Root>
{:else}
	<Accordion.Root {value} defaultValue={["item"]}>
		<Accordion.Item value="item">{@render children()}</Accordion.Item>
	</Accordion.Root>
{/if}
