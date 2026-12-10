<!--
  The Avatar.Root a part under the conformance suite is placed within: the suite renders the part
  itself, as the wrapper's child, which the demo can't take.
-->
<script lang="ts">
	import { Avatar } from "#lib/components/avatar/index.js";

	import type { ConformanceWrapperProps } from "../../../conformance/conformance-setup.js";

	let { children }: ConformanceWrapperProps = $props();
</script>

<Avatar.Root>{@render children()}</Avatar.Root>
