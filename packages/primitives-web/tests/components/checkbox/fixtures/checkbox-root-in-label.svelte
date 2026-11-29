<!-- A checkbox inside a wrapping native label, an ancestor the demo doesn't render. -->
<script lang="ts">
	import CheckboxRoot from "#lib/components/checkbox/checkbox-root.svelte";
	import type { CheckboxRootProps } from "#lib/components/checkbox/checkbox-types.js";

	let { text = "Toggle", ...rest }: { text?: string } & CheckboxRootProps = $props();
</script>

<label data-testid="label">
	<CheckboxRoot {...rest} />
	{text}
</label>
