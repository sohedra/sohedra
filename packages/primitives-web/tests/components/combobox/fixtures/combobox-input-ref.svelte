<!-- A combobox whose hidden input an app binds through `inputRef`, with `focusInput()` focusing it as a form library does. -->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";

	let inputRef: HTMLInputElement | null = $state(null);

	/** Focuses the hidden input through the bound ref. */
	export function focusInput() {
		inputRef?.focus();
	}
</script>

<Combobox.Root bind:inputRef>
	<Combobox.Input data-testid="input" />
</Combobox.Root>
