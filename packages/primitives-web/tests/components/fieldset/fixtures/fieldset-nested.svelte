<!--
  Two nested Fieldset.Roots (`data-testid` "outer" and "inner"), each disabled on its own, around a
  legend "Inner" and a field (`data-testid="root"`): the demo has one root.
-->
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
		<Fieldset.Legend>Inner</Fieldset.Legend>
		<Field.Root data-testid="root">
			<Field.Control aria-label="Control" />
		</Field.Root>
	</Fieldset.Root>
</Fieldset.Root>
