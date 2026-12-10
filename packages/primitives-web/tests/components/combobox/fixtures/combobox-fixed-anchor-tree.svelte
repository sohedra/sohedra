<!--
  combobox-tree.svelte (its props in `tree`) inside a `<div>` fixed 120px above the bottom of the
  viewport and 100px from its left (the `style={{ position: 'fixed', bottom: 120, left: 100 }}`).
-->
<script lang="ts">
	import ComboboxTree from "./combobox-tree.svelte";

	let { tree }: { tree: Record<string, unknown> } = $props();
</script>

<div style="position: fixed; bottom: 120px; left: 100px"><ComboboxTree {...tree} /></div>
