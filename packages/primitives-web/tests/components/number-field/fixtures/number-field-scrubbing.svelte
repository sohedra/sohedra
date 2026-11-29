<!--
  A ScrubArea context that scrubs with a locked mouse pointer, so a ScrubAreaCursor within renders
  without a real scrub. It starts scrubbing once mounted: the cursor moves into the body, so it
  renders on the client only.
-->
<script lang="ts">
	import { onMount, type Snippet } from "svelte";

	import { NumberFieldScrubAreaContext } from "#lib/components/number-field/number-field-context.js";

	let { children }: { children: Snippet } = $props();

	let scrubbing = $state(false);

	onMount(() => {
		scrubbing = true;
	});

	NumberFieldScrubAreaContext.set({
		get scrubbing() {
			return scrubbing;
		},
		touchInput: false,
		pointerLockDenied: false,
		attachCursor: () => () => {},
	} as unknown as Parameters<typeof NumberFieldScrubAreaContext.set>[0]);
</script>

{@render children()}
