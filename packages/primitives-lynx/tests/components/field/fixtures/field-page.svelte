<script lang="ts" module>
	import type { LynxElement } from "@sohedra/svelte-lynx";

	import type { FieldRootActions, FieldValidityState } from "../../../../src/index.js";

	export interface FieldPageApi extends Partial<FieldRootActions> {
		validity?: () => FieldValidityState;
		/** Each transition status Field.Validity had. */
		statuses?: FieldValidityState["transitionStatus"][];
		input?: () => LynxElement | null;
	}
</script>

<script lang="ts">
	import {
		Button,
		Field,
		type FieldErrorProps,
		type FieldLabelProps,
		type FieldRootProps,
		Fieldset,
		Form,
		type FormProps,
		type InputProps,
		keepPage,
	} from "../../../../src/index.js";
	import AppInput from "./app-input.svelte";

	let {
		log = [],
		api = {},
		value: first,
		field = {},
		label = {},
		input = {},
		error = {},
		form,
		isGroupOff = false,
		hasInput = true,
	}: {
		/** What the app is told: each change with its reason, and each submit with the values. */
		log?: string[];
		/** What the test calls and reads. */
		api?: FieldPageApi;
		value?: InputProps["value"];
		field?: Omit<FieldRootProps, "children">;
		label?: FieldLabelProps;
		input?: InputProps;
		error?: FieldErrorProps;
		/** A form around the field, with these props. */
		form?: FormProps | undefined;
		/** Whether the fieldset around the field is off. */
		isGroupOff?: boolean;
		hasInput?: boolean;
	} = $props();

	// svelte-ignore state_referenced_locally
	let value = $state(first);
	const given = $derived(first);
	// The test's app gives another value.
	$effect.pre(() => {
		value = given;
	});
	let root: FieldRootActions | undefined = $state();
	let element: LynxElement | null = $state.raw(null);
	// Hands the field to the test.
	$effect(() => {
		api.validate = () => root?.validate();
		api.input = () => element;
	});
	const keep = (state: FieldValidityState) => {
		api.validity = () => state;
		api.statuses = [...(api.statuses ?? []), state.transitionStatus];
	};
</script>

{#snippet content()}
	<Fieldset.Root disabled={isGroupOff}>
		<Field.Root name="email" {...field} bind:this={root} data-testid="field">
			{#snippet children({ state })}
				<Field.Label data-testid="label" {...label}><text>Email</text></Field.Label>
				{#if hasInput}
					<AppInput
						bind:value
						bind:ref={element}
						{...input}
						onValueChange={(next, details) => {
							log.push(`"${next}" ${details.reason}`);
							input.onValueChange?.(next, details);
						}}
					/>
				{/if}
				<Field.Description data-testid="hint"><text>For your receipts.</text></Field.Description>
				<Field.Error data-testid="missing" match="valueMissing">Enter an address</Field.Error>
				<Field.Error data-testid="error" match="customError" {...error} />
				<Field.Validity>
					{#snippet children({ state: validity })}
						<text>{keep(validity)}</text>
					{/snippet}
				</Field.Validity>
				<text data-testid="state">
					{(["touched", "dirty", "filled", "focused", "disabled"] as const)
						.filter((name) => state[name])
						.concat(state.valid === null ? [] : ((state.valid ? "valid" : "invalid") as never))
						.join(" ")}
				</text>
			{/snippet}
		</Field.Root>
	</Fieldset.Root>
	<Button data-testid="submit" type="submit"><text>Sign up</text></Button>
	<Button data-testid="reset" type="reset"><text>Start over</text></Button>
{/snippet}

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	{#if form}
		<Form
			onFormSubmit={(values: object) => void log.push(`submit ${JSON.stringify(values)}`)}
			{...form}
		>
			{@render content()}
		</Form>
	{:else}
		{@render content()}
	{/if}
	<text data-testid="value">{value === undefined ? "undefined" : JSON.stringify(value)}</text>
</scroll-view>
