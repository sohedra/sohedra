<script lang="ts">
	import type { ComponentProps } from "svelte";

	import {
		Button,
		Field,
		Fieldset,
		Form,
		type FieldRootProps,
		type FieldRootState,
		type FormProps,
	} from "../../../../src/index.js";
	import SecretField from "./secret-field.svelte";

	let {
		log = [],
		value: given,
		revealed: revealedGiven,
		accepts = () => true,
		form = {},
		fieldset = {},
		field = { name: "password" },
		inField = true,
		mounted = true,
		second = false,
		...secret
	}: ComponentProps<typeof SecretField> & {
		log?: string[];
		/** Whether the app takes a visibility the field writes. */
		accepts?: (next: boolean | undefined) => boolean;
		form?: Partial<FormProps>;
		fieldset?: { disabled?: boolean };
		field?: Partial<FieldRootProps>;
		inField?: boolean;
		mounted?: boolean;
		/** Another password field, whose ids start with `new `. */
		second?: boolean;
	} = $props();

	const givenNow = $derived(given);
	const revealedNow = $derived(revealedGiven);
	let value = $derived(givenNow);
	let revealed = $derived(revealedNow);
	/** What the app holds now. */
	export const held = () => ({ value, revealed });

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

{#snippet secretField()}
	{#if mounted}
		<SecretField
			bind:value
			bind:revealed={() => revealed, (next) => void (accepts(next) && (revealed = next))}
			{...secret}
			input={{
				onValueChange: (next, { reason }) => void log.push(`"${next}":${reason}`),
				...secret.input,
			}}
			onRevealedChange={(next, details) => {
				log.push(`${next ? "shown" : "hidden"}:${details.reason}`);
				secret.onRevealedChange?.(next, details);
			}}
		/>
	{/if}
{/snippet}

<box id="page" width="100%" height="100%">
	<Form
		alignItems="flex-start"
		{...form}
		onFormSubmit={(values: object) => void log.push(`submit:${JSON.stringify(values)}`)}
	>
		<Fieldset.Root {...fieldset}>
			{#if inField}
				<Field.Root {...field}>
					{#snippet children({ state }: { state: FieldRootState })}
						<Field.Label id="label"><text>Password</text></Field.Label>
						{@render secretField()}
						<Field.Error id="error" match="valueMissing">Enter a password</Field.Error>
						<Field.Error id="error" match="customError" />
						<text id="field says">{words(state) || "-"}</text>
					{/snippet}
				</Field.Root>
			{:else}
				{@render secretField()}
			{/if}
		</Fieldset.Root>
		{#if second}
			<Field.Root name="next"><SecretField name="new " /></Field.Root>
		{/if}
		<Field.Root name="note"><Field.Control id="note" width={10} /></Field.Root>
		<Button id="submit" type="submit"><text>Sign in</text></Button>
		<Button id="reset" type="reset"><text>Start over</text></Button>
	</Form>
</box>
