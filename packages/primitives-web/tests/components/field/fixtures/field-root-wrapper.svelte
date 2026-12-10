<!-- Field.Root around the conformance suite's part, disabled when the part's props say so. -->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";

	import type { ConformanceWrapperProps } from "../../../conformance/conformance-setup.js";

	let { children, partProps }: ConformanceWrapperProps = $props();
</script>

<Field.Root disabled={partProps.disabled === true}>{@render children()}</Field.Root>
