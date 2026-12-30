<script lang="ts">
	import type { ComponentProps } from "svelte";

	import {
		Button,
		DirectionProvider,
		Field,
		Fieldset,
		Form,
		type FieldRootProps,
		type FieldRootState,
		type FormProps,
	} from "../../../../src/index.js";
	import LevelSlider from "./level-slider.svelte";

	type Value = number | readonly number[] | undefined;

	let {
		log = [],
		value: given,
		accepts = () => true,
		direction,
		form = {},
		fieldset = {},
		field = { name: "level" },
		inField = true,
		mounted = true,
		...level
	}: Omit<ComponentProps<typeof LevelSlider>, "form"> & {
		log?: string[];
		/** Whether the app takes a value the slider writes. */
		accepts?: (next: Value) => boolean;
		direction?: "ltr" | "rtl";
		form?: Partial<FormProps>;
		fieldset?: { disabled?: boolean };
		field?: Partial<FieldRootProps>;
		inField?: boolean;
		mounted?: boolean;
	} = $props();

	const givenNow = $derived(given);
	let value = $derived(givenNow);
	/** The value the app holds now. */
	export const heldValue = () => value;

	const words = (state: FieldRootState) =>
		[
			state.disabled && "disabled",
			state.focused && "focused",
			state.touched && "touched",
			state.dirty && "dirty",
			state.filled && "filled",
			state.valid === null ? false : state.valid ? "valid" : "invalid",
		]
			.filter(Boolean)
			.join(" ");
</script>

{#snippet slider()}
	{#if mounted}
		<DirectionProvider {direction}>
			<LevelSlider
				bind:value={() => value, (next) => void (accepts(next) && (value = next))}
				{...level}
				onValueChange={(next, details) => {
					log.push(`${JSON.stringify(next)}:${details.reason}`);
					level.onValueChange?.(next, details);
				}}
				onValueCommitted={(next, details) => {
					log.push(`commit ${JSON.stringify(next)}:${details.reason}`);
					level.onValueCommitted?.(next, details);
				}}
			/>
		</DirectionProvider>
	{/if}
{/snippet}

<box id="page" width="100%" height="100%" paddingLeft={5}>
	<Form
		alignItems="flex-start"
		{...form}
		onFormSubmit={(values: object) => void log.push(`submit:${JSON.stringify(values)}`)}
	>
		<Fieldset.Root {...fieldset}>
			{#if inField}
				<Field.Root {...field}>
					{#snippet children({ state }: { state: FieldRootState })}
						<Field.Label id="label"><text>How loud</text></Field.Label>
						{@render slider()}
						<Field.Error id="error" />
						<text id="field says">{words(state) || "-"}</text>
					{/snippet}
				</Field.Root>
			{:else}
				{@render slider()}
			{/if}
		</Fieldset.Root>
		<Field.Root name="note"><Field.Control id="note" width={10} /></Field.Root>
		<Button id="submit" type="submit"><text>Save</text></Button>
		<Button id="reset" type="reset"><text>Start over</text></Button>
	</Form>
</box>
