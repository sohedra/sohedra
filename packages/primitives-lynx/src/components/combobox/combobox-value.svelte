<!--
  @component
  The current value of the combobox. Renders a `<text>` element, or only what `children` renders.
-->
<script module lang="ts">
	import type { ComboboxValueState } from "@sohedra/primitives-core/combobox";

	const STATE: ComboboxValueState = {};
</script>

<script lang="ts" generics="Value = unknown">
	import { resolveValueDisplay } from "@sohedra/primitives-core/foundation/list";
	import type { Snippet } from "svelte";

	import { Part } from "../../foundation/kernel/index.js";
	import { ComboboxRootContext } from "./combobox-context.js";
	import type { ComboboxValueProps } from "./combobox-types.js";

	// 1. Props
	let {
		children,
		placeholder,
		ref = $bindable(null),
		...rest
	}: ComboboxValueProps<Value> = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.Value");
	const { selection } = combobox;

	// 4. Own wiring
	// A `createItems()` collection labels values through its label accessor, not `items`.
	const display = $derived(
		resolveValueDisplay(
			selection.current,
			selection.hasSelectedValue,
			placeholder != null,
			combobox.items.labeledItems,
			combobox.items.itemToStringLabel,
		),
	);
	const isSnippet = (value: unknown): value is Snippet => typeof value === "function";
	// The context can't carry the root's value type: the snippet's own annotation states it.
	const asValue = (value: unknown) => value as Value;
</script>

{#snippet label(
	value: unknown,
)}{#if isSnippet(value)}{@render value()}{:else}{value as string}{/if}{/snippet}

<!-- The placeholder or the selected labels. -->
{#snippet content()}{#if display.placeholder}{@render label(
			placeholder,
		)}{:else}{#each display.labels as item, index (index)}{index > 0 ? ", " : ""}{@render label(
				item,
			)}{/each}{/if}{/snippet}

{#if children}
	{@render children(asValue(selection.current))}
{:else}
	<Part tag="text" bind:ref state={STATE} user={rest} body={content} />
{/if}
