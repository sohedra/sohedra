<!-- A field whose control an app exchanges, each with a value of its own. -->
<script lang="ts">
	import {
		Checkbox,
		Field,
		type FieldRootActions,
		type FieldRootProps,
	} from "../../../../src/index.js";
	import { stateWords } from "../../../kit/kit-field.js";

	let {
		log = [],
		bare = false,
		field = {},
		control = "name",
		initial = "",
	}: {
		log?: string[];
		/** Whether the control is in no field. */
		bare?: boolean;
		field?: Partial<FieldRootProps>;
		control?: "name" | "other" | "agree" | "none";
		/** What each control starts with. */
		initial?: string;
	} = $props();

	let actions: FieldRootActions | undefined = $state();
	export const validate = () => actions?.validate();
</script>

{#snippet textField(id: string)}
	<Field.Control
		{id}
		width={10}
		defaultValue={initial}
		onValueChange={(value) => void log.push(value)}
	/>
{/snippet}

{#if bare}
	{@render textField("name")}
{:else}
	<Field.Root bind:this={actions} {...field}>
		{#snippet children({ state })}
			<Field.Label id="label"><text>Name</text></Field.Label>
			{#if control === "agree"}
				<Checkbox.Root id="agree" defaultChecked={initial !== ""}><text>Agree</text></Checkbox.Root>
			{:else if control !== "none"}
				{#key control}{@render textField(control)}{/key}
			{/if}
			<Field.Error id="error" />
			<text id="field says">{stateWords(state)}</text>
		{/snippet}
	</Field.Root>
{/if}
<input id="elsewhere" width={10} />
