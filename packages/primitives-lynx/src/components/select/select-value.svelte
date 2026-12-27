<!--
  @component
  The selected value, or a placeholder. Renders a `<text>` element.
-->
<script lang="ts">
	import { resolveValueDisplay } from "@sohedra/primitives-core/foundation/list";
	import type { Snippet } from "svelte";

	import { Part } from "../../foundation/kernel/index.js";
	import { selectValueStateMapping } from "./select-attributes.js";
	import { SelectRootContext } from "./select-context.js";
	import type { SelectValueProps } from "./select-types.js";

	// 1. Props
	let { placeholder, ref = $bindable(null), children, ...rest }: SelectValueProps = $props();

	// 2. Store and context
	const select = SelectRootContext.get("Select.Value");
	const { selection } = select;

	// 4. Own wiring
	const display = $derived(
		resolveValueDisplay(
			selection.current,
			selection.hasSelectedValue,
			placeholder != null,
			select.items,
			selection.itemToStringLabel,
		),
	);
	const isSnippet = (value: unknown): value is Snippet => typeof value === "function";
</script>

{#snippet label(
	value: unknown,
)}{#if isSnippet(value)}{@render value()}{:else}{value as string}{/if}{/snippet}

<!-- The `children` snippet given the value, else the placeholder or the selected labels. -->
{#snippet content()}{#if children}{@render children(
			selection.current,
		)}{:else if display.placeholder}{@render label(
			placeholder,
		)}{:else}{#each display.labels as item, index}{index > 0 ? ", " : ""}{@render label(
				item,
			)}{/each}{/if}{/snippet}

<Part
	tag="text"
	bind:ref
	state={select.valueState}
	attrs={selectValueStateMapping}
	user={rest}
	body={content}
/>
