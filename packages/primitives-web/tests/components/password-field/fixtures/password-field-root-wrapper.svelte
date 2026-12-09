<!--
  PasswordField.Root around the conformance suite's part, disabled and revealed when the part's
  props say so.
-->
<script lang="ts">
	import { PasswordField } from "#lib/components/password-field/index.js";

	import type { ConformanceWrapperProps } from "../../../conformance/conformance-setup.js";

	let { children, partProps }: ConformanceWrapperProps = $props();
</script>

<PasswordField.Root disabled={partProps.disabled === true} revealed={partProps.revealed === true}
	>{@render children()}</PasswordField.Root
>
