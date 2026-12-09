<!--
  The hydration tree in combobox/store.test.tsx: an Autocomplete.Root named "search" whose
  input sits outside the popup, so the input owns the form value.
-->
<script lang="ts">
	import { Autocomplete } from "#lib/components/autocomplete/index.js";
</script>

<Autocomplete.Root items={["alpha", "beta"]} name="search">
	<Autocomplete.Input data-testid="input" />
	<Autocomplete.Portal>
		<Autocomplete.Positioner />
	</Autocomplete.Portal>
</Autocomplete.Root>
