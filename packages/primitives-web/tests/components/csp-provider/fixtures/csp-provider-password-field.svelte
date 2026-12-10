<!--
  A PasswordField (a Root and an Input) in a CSPProvider with `providerProps` when given, without
  one otherwise: its Input renders the style that hides the browser's own reveal button.
-->
<script lang="ts">
	import { CSPProvider } from "#lib/components/csp-provider/index.js";
	import { PasswordField } from "#lib/components/password-field/index.js";

	let { providerProps }: { providerProps?: CSPProvider.Props } = $props();
</script>

{#snippet field()}
	<PasswordField.Root>
		<PasswordField.Input aria-label="Password" />
	</PasswordField.Root>
{/snippet}

{#if providerProps}
	<CSPProvider {...providerProps}>{@render field()}</CSPProvider>
{:else}
	{@render field()}
{/if}
