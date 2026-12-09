<!--
  A combobox (`rootProps`) with a label-only entry in its collection (sparse-label.svelte) and a
  Trigger ("Open"), and no Input or popup.
-->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";

	import SparseLabel from "./combobox-sparse-label.svelte";

	let { rootProps = {} }: { rootProps?: Record<string, unknown> } = $props();
</script>

<Combobox.Root {...rootProps}>
	<SparseLabel />
	<Combobox.Trigger>Open</Combobox.Trigger>
</Combobox.Root>
