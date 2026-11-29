<!--
  The canonical Separator: a Separator with every prop the test passes, given a height so the
  browser's visibility check has a box to see.
-->
<script lang="ts">
	import { Separator, type SeparatorProps } from "#lib/components/separator/index.js";

	let { style = "height: 1px", ...props }: SeparatorProps = $props();
</script>

<Separator {style} {...props} />
