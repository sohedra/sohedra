<!--
  @component
  Renders its children only when the list is empty. Requires the `items` prop on the root component.
  Renders a `<box>` element.
-->
<script module lang="ts">
	import type { ComboboxEmptyState } from "@sohedra/primitives-core/combobox";

	const STATE: ComboboxEmptyState = {};
</script>

<script lang="ts">
	import { attachmentProps, Part } from "../../foundation/kernel/index.js";
	import { ComboboxRootContext } from "./combobox-context.js";
	import type { ComboboxEmptyProps } from "./combobox-types.js";

	// 1. Props
	let { ref = $bindable(null), children, ...rest }: ComboboxEmptyProps = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.Empty");

	// 4. Own wiring
	// The combobox reads whether the list has an empty message (Escape then stays here).
	const attachment = attachmentProps((element) => {
		combobox.elements.setEmpty(element);
		return () => combobox.elements.setEmpty(null);
	});
</script>

<!-- The user's `children` while the list is empty, else nothing. -->
{#snippet content({ state }: { state: ComboboxEmptyState })}
	{#if combobox.listEmpty}
		{@render children?.({
			state,
		})}
	{/if}
{/snippet}

<!-- Not shrunk: OpenTUI gives a list without items a row, which it takes from its neighbors. -->
<Part bind:ref state={STATE} flexShrink={0} {...attachment} user={rest} body={content} />
