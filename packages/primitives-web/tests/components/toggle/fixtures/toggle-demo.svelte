<!-- Toggle from its one part, with `props` on it. -->
<script lang="ts">
	import { Toggle } from "#lib/components/toggle/index.js";

	let { props = {} }: { props?: Record<string, unknown> } = $props();
</script>

<Toggle aria-label="Bold" {...props}>B</Toggle>
