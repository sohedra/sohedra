<!-- combobox-tree.svelte (its props in `tree`) inside what the tests wrap a combobox in: a Field.Root (`field`, with a Field.Label `fieldLabel` before the combobox, a span Field.Label that… -->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { Form } from "#lib/components/form/index.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	import ComboboxTree from "./combobox-tree.svelte";

	let {
		tree = {},
		field,
		fieldLabel,
		spanLabel = false,
		description = false,
		fieldError = false,
		fieldErrorProps = {},
		fieldErrorText,
		sohedraForm,
		form,
		withSubmit = false,
		onOuterKeyDown,
		externalForm,
		withOutsideAfter = false,
	}: {
		tree?: Record<string, unknown>;
		field?: Record<string, unknown>;
		fieldLabel?: Record<string, unknown>;
		spanLabel?: boolean;
		description?: boolean;
		fieldError?: boolean;
		fieldErrorProps?: Record<string, unknown>;
		fieldErrorText?: string;
		sohedraForm?: Record<string, unknown>;
		form?: Record<string, unknown>;
		withSubmit?: boolean;
		onOuterKeyDown?: (event: KeyboardEvent) => void;
		externalForm?: (event: SubmitEvent) => void;
		withOutsideAfter?: boolean;
	} = $props();
</script>

{#snippet span({ props, children }: RenderSnippetProps<unknown>)}
	<span {...props}>{@render children?.()}</span>
{/snippet}

{#snippet fielded()}
	{#if field}
		<Field.Root {...field}>
			{#if fieldLabel}<Field.Label data-testid="label" {...fieldLabel}>Search</Field.Label>{/if}
			<ComboboxTree {...tree} />
			{#if spanLabel}<Field.Label data-testid="label" nativeLabel={false} render={span} />{/if}
			{#if description}<Field.Description data-testid="description" />{/if}
			{#if fieldError && fieldErrorText !== undefined}
				<Field.Error data-testid="error" {...fieldErrorProps}>{fieldErrorText}</Field.Error>
			{:else if fieldError}
				<Field.Error data-testid="error" {...fieldErrorProps} />
			{/if}
		</Field.Root>
	{:else}
		<ComboboxTree {...tree} />
	{/if}
{/snippet}

{#snippet formed()}
	{#if sohedraForm}
		<Form {...sohedraForm}>
			{@render fielded()}
			{#if withSubmit}<button type="submit">Submit</button>{/if}
		</Form>
	{:else if form}
		<form data-testid="form" {...form}>
			{@render fielded()}
			{#if withSubmit}<button type="submit">Submit</button>{/if}
		</form>
	{:else}
		{@render fielded()}
	{/if}
{/snippet}

{#if externalForm}
	<form id="external-form" onsubmit={externalForm}><button type="submit">Submit</button></form>
{/if}
{#if onOuterKeyDown}
	<div data-testid="outer" role="presentation" onkeydown={onOuterKeyDown}>{@render formed()}</div>
{:else}
	{@render formed()}
{/if}
{#if withOutsideAfter}<button data-testid="outside">Outside</button>{/if}
