<!-- Places a Combobox part where the conformance renders it (each part's `render` in its Combobox*.test.tsx): in a Combobox.Root, and inside the layers `layer` names. -->
<script lang="ts" module>
	export type ConformanceLayer =
		| "root"
		| "open-root"
		| "items-root"
		| "clear"
		| "portal"
		| "positioner"
		| "empty"
		| "group"
		| "item"
		| "label"
		| "chips"
		| "chip";
</script>

<script lang="ts">
	import type { Snippet } from "svelte";

	import { Combobox } from "#lib/components/combobox/index.js";

	let {
		children,
		partProps,
		layer,
	}: { children: Snippet; partProps: Record<string, unknown>; layer: ConformanceLayer } = $props();

	// The original renders these layers `open` (or `defaultOpen`); the others closed unless the part's
	// state props say otherwise.
	const openLayers: ConformanceLayer[] = ["open-root", "portal", "positioner", "empty", "group"];
	const open = $derived(
		openLayers.includes(layer) ? partProps.open !== false : (partProps.open as boolean | undefined),
	);
</script>

{#if layer === "root" || layer === "open-root"}
	<Combobox.Root {open}>{@render children()}</Combobox.Root>
{:else if layer === "items-root"}
	<Combobox.Root items={["a"]} {open}>{@render children()}</Combobox.Root>
{:else if layer === "clear"}
	<Combobox.Root defaultValue="a" {open}>
		<Combobox.Input aria-label="Search" />
		{@render children()}
	</Combobox.Root>
{:else if layer === "portal"}
	<Combobox.Root {open}>
		<Combobox.Portal>{@render children()}</Combobox.Portal>
	</Combobox.Root>
{:else if layer === "positioner"}
	<Combobox.Root {open}>
		<Combobox.Portal
			><Combobox.Positioner>{@render children()}</Combobox.Positioner></Combobox.Portal
		>
	</Combobox.Root>
{:else if layer === "empty"}
	<Combobox.Root {open}>
		<Combobox.Portal>
			<Combobox.Positioner>
				<Combobox.Popup aria-label="Options">
					{@render children()}
					<Combobox.List aria-label="Options" />
				</Combobox.Popup>
			</Combobox.Positioner>
		</Combobox.Portal>
	</Combobox.Root>
{:else if layer === "group"}
	<Combobox.Root {open}><Combobox.Group>{@render children()}</Combobox.Group></Combobox.Root>
{:else if layer === "item"}
	<Combobox.Root><Combobox.Item>{@render children()}</Combobox.Item></Combobox.Root>
{:else if layer === "label"}
	<Combobox.Root>
		{@render children()}
		<Combobox.Trigger>Open</Combobox.Trigger>
		<Combobox.Portal>
			<Combobox.Positioner>
				<Combobox.Popup>
					<Combobox.Input />
				</Combobox.Popup>
			</Combobox.Positioner>
		</Combobox.Portal>
	</Combobox.Root>
{:else if layer === "chips"}
	<Combobox.Root multiple><Combobox.Chips>{@render children()}</Combobox.Chips></Combobox.Root>
{:else if layer === "chip"}
	<Combobox.Root multiple>
		<Combobox.Chips><Combobox.Chip>{@render children()}</Combobox.Chip></Combobox.Chips>
	</Combobox.Root>
{/if}
