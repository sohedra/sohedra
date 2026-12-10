<!--
	A `hiddenUntilFound` Panel without motion until the "enable motion" button adds its transition
	class and inline duration.
-->
<script lang="ts">
	const PANEL_CONTENT = "This is panel content";
	import { Collapsible } from "#lib/components/collapsible/index.js";

	let motionEnabled = $state(false);
</script>

<button type="button" onclick={() => (motionEnabled = true)}>enable motion</button>

<Collapsible.Root>
	<Collapsible.Trigger>Trigger</Collapsible.Trigger>
	<Collapsible.Panel
		class={motionEnabled ? "transition-test-panel" : undefined}
		data-testid="panel"
		hiddenUntilFound
		keepMounted
		style={motionEnabled ? "transition-duration: 123ms" : undefined}
	>
		{PANEL_CONTENT}
	</Collapsible.Panel>
</Collapsible.Root>
