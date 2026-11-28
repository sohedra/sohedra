<!-- A Switch.Root with a Switch.Thumb inside. -->
<script lang="ts">
	import type { SwitchRootProps } from "#lib/components/switch/index.js";
	import SwitchRoot from "#lib/components/switch/switch-root.svelte";
	import SwitchThumb from "#lib/components/switch/switch-thumb.svelte";

	let { ...rest }: SwitchRootProps = $props();
</script>

<SwitchRoot {...rest}>
	<SwitchThumb data-testid="thumb" style="display: inline-block; width: 16px; height: 16px" />
</SwitchRoot>
