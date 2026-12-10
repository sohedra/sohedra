<!--
  The OTPField demo (`data-testid="root"`, four slots) directly in a Fieldset.Root, with no Field
  around it.
-->
<script lang="ts">
	import { Fieldset } from "#lib/components/fieldset/index.js";

	import OTPFieldDemo from "./otp-field-demo.svelte";

	let { disabled = false }: { disabled?: boolean } = $props();
</script>

<Fieldset.Root {disabled}>
	<OTPFieldDemo length={4} data-testid="root" />
</Fieldset.Root>
