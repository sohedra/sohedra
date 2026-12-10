<!--
  The Progress.Root a part under the conformance suite is placed within, given the value in the
  part's props: the suite renders the part itself, as the wrapper's child, which the demo can't take.
-->
<script lang="ts">
	import { Progress } from "#lib/components/progress/index.js";

	import type { ConformanceWrapperProps } from "../../../conformance/conformance-setup.js";

	let { children, partProps }: ConformanceWrapperProps = $props();
</script>

<Progress.Root value={(partProps.value as number | undefined) ?? 40}
	>{@render children()}</Progress.Root
>
