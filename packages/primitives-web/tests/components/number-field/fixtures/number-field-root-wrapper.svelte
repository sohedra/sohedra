<!-- The NumberField.Root a conformance part is placed within, disabled as the part's props say. -->
<script lang="ts">
	import { NumberField } from "#lib/components/number-field/index.js";

	import type { ConformanceWrapperProps } from "../../../conformance/conformance-setup.js";

	let { children, partProps }: ConformanceWrapperProps = $props();
</script>

<NumberField.Root disabled={partProps.disabled === true}>{@render children()}</NumberField.Root>
