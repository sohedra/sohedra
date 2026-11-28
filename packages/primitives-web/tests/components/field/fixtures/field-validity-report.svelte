<!-- A Field.Validity that reports the state it passes to its children whenever it changes. -->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";

	import ValidityReportItem from "./field-validity-report-item.svelte";

	let { onValidity }: { onValidity: (state: Field.Validity.State) => void } = $props();
</script>

<Field.Validity>
	{#snippet children({ state })}
		<ValidityReportItem {state} {onValidity} />
	{/snippet}
</Field.Validity>
