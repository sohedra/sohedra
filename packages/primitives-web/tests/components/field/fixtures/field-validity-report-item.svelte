<!-- Reports a Field.Validity state (see validity-report.svelte). -->
<script lang="ts">
	import type { Field } from "#lib/components/field/index.js";

	let {
		state,
		onValidity,
	}: { state: Field.Validity.State; onValidity: (state: Field.Validity.State) => void } = $props();

	$effect.pre(() => {
		onValidity(state);
	});
</script>
