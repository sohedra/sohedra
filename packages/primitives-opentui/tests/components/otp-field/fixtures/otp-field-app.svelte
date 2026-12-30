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
	import CodeField from "./code-field.svelte";

	let {
		log = [],
		value: given,
		accepts = () => true,
		direction,
		form = {},
		fieldset = {},
		field = { name: "code" },
		inField = true,
		mounted = true,
		...code
	}: Omit<ComponentProps<typeof CodeField>, "form"> & {
		log?: string[];
		/** Whether the app takes a value the field writes. */
		accepts?: (next: string | undefined) => boolean;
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

{#snippet codeField()}
	{#if mounted}
		<DirectionProvider {direction}>
			<CodeField
				bind:value={() => value, (next) => void (accepts(next) && (value = next))}
				{...code}
				onValueChange={(next, details) => {
					log.push(`"${next}":${details.reason}`);
					code.onValueChange?.(next, details);
				}}
				onValueInvalid={(text, details) => {
					log.push(`invalid "${text}":${details.reason}`);
					code.onValueInvalid?.(text, details);
				}}
				onValueComplete={(next, details) => {
					log.push(`complete "${next}":${details.reason}`);
					code.onValueComplete?.(next, details);
				}}
			/>
		</DirectionProvider>
	{/if}
{/snippet}

<box id="page" width="100%" height="100%">
	<Form
		alignItems="flex-start"
		{...form}
		onFormSubmit={(values: object) => void log.push(`submit:${JSON.stringify(values)}`)}
	>
		<Button id="before"><text>Back</text></Button>
		<Fieldset.Root {...fieldset}>
			{#if inField}
				<Field.Root {...field}>
					{#snippet children({ state }: { state: FieldRootState })}
						<Field.Label id="label"><text>Your code</text></Field.Label>
						{@render codeField()}
						{#if form.errors}
							<Field.Error id="error" />
						{:else}
							<Field.Error id="error" match="valueMissing">Enter the code</Field.Error>
							<Field.Error id="error" match="patternMismatch">Some are missing</Field.Error>
							<Field.Error id="error" match="customError" />
						{/if}
						<text id="field says">{words(state) || "-"}</text>
					{/snippet}
				</Field.Root>
			{:else}
				{@render codeField()}
			{/if}
		</Fieldset.Root>
		<Field.Root name="note"><Field.Control id="note" width={10} /></Field.Root>
		<Button id="submit" type="submit"><text>Send</text></Button>
		<Button id="reset" type="reset"><text>Start over</text></Button>
	</Form>
</box>
