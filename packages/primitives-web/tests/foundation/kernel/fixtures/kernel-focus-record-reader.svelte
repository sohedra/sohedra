<script lang="ts">
	import { attachRef, webPlatform } from "#lib/foundation/kernel/index.js";

	// Read during setup, before the part below attaches and the record starts listening.
	const focused = $derived(webPlatform.focus.record.element);
</script>

<div {@attach attachRef(() => {})}><button data-testid="button">A</button></div>
<output data-testid="focused">{focused === null ? "none" : focused.tagName}</output>
