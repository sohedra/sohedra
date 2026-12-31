<!-- autocomplete-tree.svelte (its props in `tree`) inside what the tests wrap an autocomplete in: a Field.Root (`field`, with a span Field.Label that isn't a native label after it with… -->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { Form } from "#lib/components/form/index.js";
	import { Switch } from "#lib/components/switch/index.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	import AutocompleteTree from "./autocomplete-tree.svelte";

	let {
		tree = {},
		field,
		spanLabel = false,
		description = false,
		fieldError = false,
		fieldErrorProps = {},
		fieldErrorText,
		sohedraForm,
		form,
		withSubmit = false,
		externalForm,
		externalSubmit = false,
		withSwitch = false,
	}: {
		tree?: Record<string, unknown>;
		field?: Record<string, unknown>;
		spanLabel?: boolean;
		description?: boolean;
		fieldError?: boolean;
		fieldErrorProps?: Record<string, unknown>;
		fieldErrorText?: string;
		sohedraForm?: Record<string, unknown>;
		form?: Record<string, unknown>;
		withSubmit?: boolean;
		externalForm?: (event: SubmitEvent) => void;
		externalSubmit?: boolean;
		withSwitch?: boolean;
	} = $props();
</script>

{#snippet span({ props, children }: RenderSnippetProps<unknown>)}
	<span {...props}>{@render children?.()}</span>
{/snippet}

{#snippet fielded()}
	{#if field}
		<Field.Root {...field}>
			<AutocompleteTree {...tree} />
			{#if fieldError && fieldErrorText !== undefined}
				<Field.Error data-testid="error" {...fieldErrorProps}>{fieldErrorText}</Field.Error>
			{:else if fieldError}
				<Field.Error data-testid="error" {...fieldErrorProps} />
			{/if}
			{#if spanLabel}<Field.Label data-testid="label" nativeLabel={false} render={span} />{/if}
			{#if description}<Field.Description data-testid="description" />{/if}
		</Field.Root>
	{:else}
		<AutocompleteTree {...tree} />
	{/if}
{/snippet}

{#if externalForm}
	<form id="external-form" onsubmit={externalForm}>
		{#if externalSubmit}<button type="submit">Submit</button>{/if}
	</form>
{/if}
{#if sohedraForm}
	<Form {...sohedraForm}>
		{@render fielded()}
		{#if withSubmit}<button type="submit">Submit</button>{/if}
	</Form>
{:else if form}
	<form {...form}>
		{@render fielded()}
		{#if withSubmit}<button type="submit">Submit</button>{/if}
	</form>
{:else}
	{@render fielded()}
{/if}
{#if withSwitch}<Switch.Root aria-label="Unrelated switch" />{/if}
