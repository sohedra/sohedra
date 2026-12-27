<!-- A toolbar whose text field is a number field's. -->
<script lang="ts">
	import { NumberField, Toolbar, type NumberFieldRootProps } from "../../../../src/index.js";

	let props: NumberFieldRootProps = $props();
</script>

<Toolbar.Root>
	<NumberField.Root {...props}>
		<Toolbar.Input data-testid="size">
			{#snippet render({ props })}<NumberField.Input {...props} />{/snippet}
		</Toolbar.Input>
	</NumberField.Root>
</Toolbar.Root>
