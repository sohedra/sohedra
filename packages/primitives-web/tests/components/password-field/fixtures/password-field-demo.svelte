<!--
  The canonical PasswordField: a Root (every other prop, `revealed` bindable) with an Input
  (`input`, named "Password" unless `nativeLabel` names it) and a Toggle (`toggle`, named "Show
  password"); the other props say what they add where they are declared.
-->
<script lang="ts">
	import {
		PasswordField,
		type PasswordFieldGroupProps,
		type PasswordFieldInputProps,
		type PasswordFieldRootProps,
		type PasswordFieldToggleIndicatorProps,
		type PasswordFieldToggleProps,
		type PasswordFieldToggleState,
	} from "#lib/components/password-field/index.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	let {
		revealed = $bindable(),
		input = {},
		toggle = {},
		group,
		indicator,
		looseIndicator,
		showInput = true,
		showToggle = true,
		nativeLabel,
		spanToggle = false,
		...rootProps
	}: PasswordFieldRootProps & {
		/** The Input's props. */
		input?: PasswordFieldInputProps & Record<string, unknown>;
		/** The Toggle's props. */
		toggle?: PasswordFieldToggleProps & Record<string, unknown>;
		/** Wraps the Input and the Toggle in a Group with these props. */
		group?: PasswordFieldGroupProps & Record<string, unknown>;
		/** Puts a ToggleIndicator (`data-testid="indicator"`) with these props in the Toggle. */
		indicator?: PasswordFieldToggleIndicatorProps & Record<string, unknown>;
		/** Puts a ToggleIndicator (`data-testid="indicator"`) with these props outside the Toggle. */
		looseIndicator?: PasswordFieldToggleIndicatorProps & Record<string, unknown>;
		/** `false` leaves the Input out. */
		showInput?: boolean;
		/** `false` leaves the Toggle out. */
		showToggle?: boolean;
		/** A `<label>` before the field, for the Input's `id` or the Root's. */
		nativeLabel?: string;
		/** Renders the Toggle as a `<span>` (`nativeButton={false}`, `data-testid="toggle"`). */
		spanToggle?: boolean;
	} = $props();
</script>

{#snippet span({ props, children }: RenderSnippetProps<PasswordFieldToggleState>)}
	<!-- A size, so a pointer can press it without an indicator inside. -->
	<span {...props} data-testid="toggle" style="display: inline-block; width: 1em; height: 1em"
		>{@render children?.()}</span
	>
{/snippet}

{#snippet parts()}
	{#if showInput}
		<PasswordField.Input
			aria-label={nativeLabel === undefined ? "Password" : undefined}
			{...input}
		/>
	{/if}
	{#if showToggle}
		<PasswordField.Toggle
			aria-label="Show password"
			{...spanToggle ? { nativeButton: false, render: span } : {}}
			{...toggle}
		>
			{#if indicator}
				<PasswordField.ToggleIndicator data-testid="indicator" {...indicator} />
			{/if}
		</PasswordField.Toggle>
	{/if}
	{#if looseIndicator}
		<PasswordField.ToggleIndicator data-testid="indicator" {...looseIndicator} />
	{/if}
{/snippet}

{#if nativeLabel !== undefined}
	<label for={input.id ?? rootProps.id}>{nativeLabel}</label>
{/if}
<PasswordField.Root {...rootProps} bind:revealed>
	{#if group}
		<PasswordField.Group {...group}>{@render parts()}</PasswordField.Group>
	{:else}
		{@render parts()}
	{/if}
</PasswordField.Root>
