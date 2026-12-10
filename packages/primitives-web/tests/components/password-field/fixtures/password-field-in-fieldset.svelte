<!--
  The demo in a Fieldset.Root with no Field.Root around it, which the in-field fixture can't show:
  `fieldset` is the Fieldset.Root's props; every other prop goes to the demo.
-->
<script lang="ts">
	import type { ComponentProps } from "svelte";

	import { Fieldset, type FieldsetRootProps } from "#lib/components/fieldset/index.js";

	import PasswordFieldDemo from "./password-field-demo.svelte";

	let {
		fieldset = {},
		...demo
	}: ComponentProps<typeof PasswordFieldDemo> & { fieldset?: FieldsetRootProps } = $props();
</script>

<Fieldset.Root {...fieldset}>
	<Fieldset.Legend>Account</Fieldset.Legend>
	<PasswordFieldDemo {...demo} />
</Fieldset.Root>
