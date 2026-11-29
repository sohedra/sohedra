<!--
  @component
  A text label of the currently selected item. Renders a `<span>` element.
-->
<script lang="ts">
	import { resolveValueDisplay } from "@sohedra/primitives-core/select";
	import type { Snippet } from "svelte";

	import { attachRef, Part } from "../../foundation/kernel/index.js";
	import { selectValueStateMapping } from "./select-attributes.js";
	import { SelectRootContext } from "./select-context.js";
	import type { SelectValueProps } from "./select-types.js";

	// 1. Props
	let { placeholder, ref = $bindable(null), children, ...rest }: SelectValueProps = $props();

	// 2. Store and context
	const select = SelectRootContext.get("Select.Value");
	const selection = select.selection;

	// 4. Own wiring
	const display = $derived(
		resolveValueDisplay(
			selection.current,
			selection.hasSelectedValue,
			placeholder != null,
			selection.items,
			selection.itemToStringLabel,
		),
	);

	// Item-aligned placement lines the selected text up with this element.
	const attachValue = attachRef<HTMLElement>(
		(element) => select.setValueElement(element),
		() => select.valueElement as HTMLElement | null,
	);

	const isSnippet = (value: unknown): value is Snippet => typeof value === "function";
</script>

{#snippet label(value: unknown)}
	{#if isSnippet(value)}{@render value()}{:else}{value as string}{/if}
{/snippet}

<!-- The `children` snippet given the value, else the placeholder or the selected labels. -->
{#snippet content()}
	{#if children}
		{@render children(selection.current)}
	{:else if display.placeholder}
		{@render label(placeholder)}
	{:else}
		{#each display.labels as item, index (index)}{index > 0 ? ", " : ""}{@render label(item)}{/each}
	{/if}
{/snippet}

<Part
	tag="span"
	bind:ref
	state={select.valueState}
	attrs={selectValueStateMapping}
	{@attach attachValue}
	user={rest}
	body={content}
/>
