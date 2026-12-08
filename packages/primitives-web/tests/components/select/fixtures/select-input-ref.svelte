<!--
  The demo with `bind:inputRef`, which the demo's spread props can't bind: `focusInput()` focuses
  the bound input, as a form library does to show an invalid field.
-->
<script lang="ts">
	import { Select } from "#lib/components/select/index.js";

	let inputRef: HTMLInputElement | null = $state(null);

	/** Focuses the input `bind:inputRef` holds. */
	export function focusInput(): void {
		inputRef?.focus();
	}
</script>

<Select.Root bind:inputRef>
	<Select.Trigger data-testid="trigger"><Select.Value placeholder="Pick a fruit" /></Select.Trigger>
	<Select.Portal>
		<Select.Positioner>
			<Select.Popup>
				<Select.Item value="apple"><Select.ItemText>Apple</Select.ItemText></Select.Item>
			</Select.Popup>
		</Select.Positioner>
	</Select.Portal>
</Select.Root>
