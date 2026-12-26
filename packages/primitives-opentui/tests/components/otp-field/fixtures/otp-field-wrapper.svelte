<!-- An OTP field of one character around a part of its own. -->
<script lang="ts">
	import { OTPField } from "../../../../src/index.js";
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-part.js";

	let { children: part, stateProps }: ConformanceWrapperProps = $props();
</script>

<OTPField.Root length={1} {...stateProps}>{@render part()}</OTPField.Root>
