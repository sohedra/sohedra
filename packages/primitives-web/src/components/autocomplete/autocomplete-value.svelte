<!--
  @component
  The current value of the autocomplete. Doesn't render its own HTML element.
-->
<script lang="ts">
	import { ComboboxRootContext } from "../combobox/combobox-context.js";
	import type { AutocompleteValueProps } from "./autocomplete-types.js";

	// 1. Props
	let { children }: AutocompleteValueProps = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Autocomplete.Value");
</script>

<!-- The input's text, which shows an inline completion too; a list of strings shows joined. -->
{#if children}{@render children(
		combobox.inputText,
	)}{:else if Array.isArray(combobox.inputValue)}{combobox.inputValue.join(
		"",
	)}{:else}{combobox.inputText}{/if}
