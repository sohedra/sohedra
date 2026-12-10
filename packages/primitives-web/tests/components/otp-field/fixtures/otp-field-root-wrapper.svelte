<!--
  The OTPField.Root a conformance part is placed within, disabled as the part's props say. A first
  slot comes before the part: the first slot ignores `aria-label` (the field's label names it), and
  the suite checks that the part forwards one.
-->
<script lang="ts">
	import { OTPField } from "#lib/components/otp-field/index.js";

	import type { ConformanceWrapperProps } from "../../../conformance/conformance-setup.js";

	let { children, partProps }: ConformanceWrapperProps = $props();
</script>

<OTPField.Root length={2} disabled={partProps.disabled === true}>
	<OTPField.Input />{@render children()}
</OTPField.Root>
