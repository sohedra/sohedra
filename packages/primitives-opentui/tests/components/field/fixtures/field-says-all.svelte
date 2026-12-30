<!-- A field that hands all it knows of its validity to `told`. -->
<script lang="ts">
	import {
		Field,
		type FieldControlProps,
		type FieldRootActions,
		type FieldRootProps,
		type FieldValidityState,
	} from "../../../../src/index.js";

	let {
		field,
		control = {},
		told = [],
	}: {
		log?: string[];
		field: Partial<FieldRootProps>;
		control?: Partial<FieldControlProps>;
		told?: FieldValidityState[];
	} = $props();

	let actions: FieldRootActions | undefined = $state();
	export const validate = () => actions?.validate();

	function tell(state: FieldValidityState) {
		told.push(state);
		return state.validity.valid === false ? "✗" : "✓";
	}
</script>

<Field.Root bind:this={actions} {...field}>
	<Field.Control id="control" width={10} {...control} />
	<Field.Validity>
		{#snippet children({ state })}<text>{tell(state)}</text>{/snippet}
	</Field.Validity>
</Field.Root>
