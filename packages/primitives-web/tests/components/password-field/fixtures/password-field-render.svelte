<!--
  A PasswordField whose Input renders through a `render` snippet, which the demo can't show: the
  snippet `mode` names (see `Mode`), in a Field.Root with a label "Password" when `field` is given,
  and in a Form with a Field.Error when `form` is given. A Toggle follows unless `toggle` is false.
-->
<script lang="ts" module>
	/**
	 * `own-id`: an `<input id="actual">`; `keyed`: an `<input>` remade when `step` changes; `probe`:
	 * an `<input>` that reports its type when it attaches (`onAttach`); `deferred`: an `<input>`
	 * that mounts once "Show input" is pressed; `input`: an Input part (`renderInput` props);
	 * `input-with-error`: an Input with a Field.Error beside it; `styled-input`: an Input with a
	 * class from its validity; `callback-field`: an `<input>` beside a separate Field "Other".
	 */
	export type Mode =
		| "own-id"
		| "keyed"
		| "probe"
		| "deferred"
		| "input"
		| "input-with-error"
		| "styled-input"
		| "callback-field";
</script>

<script lang="ts">
	import { Field, type FieldRootProps } from "#lib/components/field/index.js";
	import { Form, type FormProps } from "#lib/components/form/index.js";
	import { Input, type InputProps } from "#lib/components/input/index.js";
	import {
		PasswordField,
		type PasswordFieldInputProps,
		type PasswordFieldRootProps,
	} from "#lib/components/password-field/index.js";

	let {
		mode,
		root = {},
		input = {},
		renderInput = {},
		toggle = true,
		field,
		form,
		step = 0,
		onAttach,
		other = {},
	}: {
		mode: Mode;
		/** The Root's props. */
		root?: PasswordFieldRootProps;
		/** PasswordField.Input's props. */
		input?: PasswordFieldInputProps & Record<string, unknown>;
		/** The Input part's own props in the `input` modes. */
		renderInput?: InputProps & Record<string, unknown>;
		/** `false` leaves the Toggle out. */
		toggle?: boolean;
		/** Wraps the field in a Field.Root with these props and a Field.Label "Password". */
		field?: FieldRootProps;
		/** Wraps the Field in a Form with these props, and adds a Field.Error (`error`). */
		form?: FormProps;
		/** The key of the `keyed` input. */
		step?: number;
		/** Receives the `probe` input's type when it attaches. */
		onAttach?: (type: string) => void;
		/** The separate Field's control props in `callback-field`. */
		other?: { field?: FieldRootProps; control?: InputProps };
	} = $props();

	let shown = $state(false);
</script>

{#snippet password()}
	<PasswordField.Root {...root}>
		<PasswordField.Input {...input}>
			{#snippet render({ props })}
				{#if mode === "own-id"}
					<input {...props} id="actual" />
				{:else if mode === "keyed"}
					{#key step}
						<input {...props} />
					{/key}
				{:else if mode === "probe"}
					<input {...props} {@attach (node) => onAttach?.(node.type)} />
				{:else if mode === "deferred"}
					{#if shown}
						<input {...props} />
					{/if}
				{:else if mode === "input"}
					<Input {...props} {...renderInput} />
				{:else if mode === "input-with-error"}
					<div>
						<Input {...props} {...renderInput} />
						<Field.Error match data-testid="render-error">Required</Field.Error>
					</div>
				{:else if mode === "styled-input"}
					<Input {...props} class={(state) => (state.valid === false ? "invalid" : "valid")} />
				{:else}
					<div>
						<input {...props} />
						<Field.Root name="other" {...other.field}>
							<Field.Label>Other</Field.Label>
							<Input {...other.control} />
						</Field.Root>
					</div>
				{/if}
			{/snippet}
		</PasswordField.Input>
		{#if toggle}
			<PasswordField.Toggle aria-label="Show password" />
		{/if}
	</PasswordField.Root>
	{#if mode === "deferred"}
		<button type="button" onclick={() => (shown = true)}>Show input</button>
	{/if}
{/snippet}

{#snippet inField()}
	{#if field}
		<Field.Root {...field}>
			<Field.Label>Password</Field.Label>
			{@render password()}
			{#if form}
				<Field.Error data-testid="error" />
			{/if}
		</Field.Root>
	{:else}
		{@render password()}
	{/if}
{/snippet}

{#if form}
	<Form {...form}>{@render inField()}</Form>
{:else}
	{@render inField()}
{/if}
