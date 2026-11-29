<!-- The Collapsible.Root a conformance part is placed within: open as the part's props say, else
	open by default. -->
<script lang="ts">
	import { Collapsible } from "#lib/components/collapsible/index.js";

	import type { ConformanceWrapperProps } from "../../../conformance/conformance-setup.js";

	let { children, partProps }: ConformanceWrapperProps = $props();
</script>

<Collapsible.Root open={partProps.open as boolean | undefined} defaultOpen>
	{@render children()}
</Collapsible.Root>
