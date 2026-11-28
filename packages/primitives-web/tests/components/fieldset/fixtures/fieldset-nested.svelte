<!-- Two nested Fieldset.Roots, each disabled on its own, around a legend and a field. -->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { Fieldset } from "#lib/components/fieldset/index.js";

	let {
		outerDisabled = false,
		innerDisabled = false,
	}: { outerDisabled?: boolean; innerDisabled?: boolean } = $props();
</script>

<Fieldset.Root disabled={outerDisabled} data-testid="outer">
	<Fieldset.Root disabled={innerDisabled} data-testid="inner">
		<Fieldset.Legend data-testid="legend">Inner</Fieldset.Legend>
		<Field.Root data-testid="root">
			<Field.Control data-testid="control" />
		</Field.Root>
	</Fieldset.Root>
</Fieldset.Root>
