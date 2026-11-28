<!-- A parent that changes a plain (unbound) `checked` from outside. -->
<script lang="ts">
	import SwitchRoot from "#lib/components/switch/switch-root.svelte";

	let checked = $state(false);
</script>

<button type="button" onclick={() => (checked = !checked)}>Toggle</button>
<SwitchRoot {checked} />
