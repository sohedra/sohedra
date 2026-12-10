<!--
  The Toolbar.Root a Toolbar part is placed within for the conformance suite. The suite's `disabled`
  state goes to the root, which disables the part.
-->
<script lang="ts">
	import { Toolbar } from "#lib/components/toolbar/index.js";

	import type { ConformanceWrapperProps } from "../../../conformance/conformance-setup.js";

	let { children, partProps }: ConformanceWrapperProps = $props();
</script>

<Toolbar.Root disabled={partProps.disabled as boolean | undefined}
	>{@render children()}</Toolbar.Root
>
