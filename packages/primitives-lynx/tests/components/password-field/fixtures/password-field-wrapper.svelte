<!-- A password field around a part of its own. -->
<script lang="ts">
	import { PasswordField } from "../../../../src/index.js";
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-part.js";

	let { children: part, stateProps }: ConformanceWrapperProps = $props();
</script>

<PasswordField.Root {...stateProps}>{@render part()}</PasswordField.Root>
