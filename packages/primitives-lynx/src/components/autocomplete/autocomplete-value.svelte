<!--
  @component
  The current value of the autocomplete. Renders a `<text>` element, or only what `children` renders.
-->
<script module lang="ts">
	import type { ComboboxValueState } from "@sohedra/primitives-core/combobox";

	const STATE: ComboboxValueState = {};
</script>

<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { ComboboxRootContext } from "../combobox/combobox-context.js";
	import type { AutocompleteValueProps } from "./autocomplete-types.js";

	// 1. Props
	let { children, ref = $bindable(null), ...rest }: AutocompleteValueProps = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Autocomplete.Value");

	// 4. Own wiring
	/** The input's text, which shows an inline completion too; a list of strings shows joined. */
	const shown = $derived(
		Array.isArray(combobox.inputValue) ? combobox.inputValue.join("") : combobox.inputText,
	);
</script>

{#snippet content()}{shown}{/snippet}

{#if children}
	{@render children(combobox.inputText)}
{:else}
	<Part tag="text" bind:ref state={STATE} user={rest} body={content} />
{/if}
