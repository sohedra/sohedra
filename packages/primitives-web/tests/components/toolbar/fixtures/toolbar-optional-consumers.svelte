<!-- An optional toolbar context consumer outside and inside a vertical Toolbar.Root. -->
<script lang="ts">
	import { Toolbar } from "#lib/components/toolbar/index.js";

	import OptionalConsumer from "./toolbar-optional-consumer.svelte";
</script>

<div>
	<OptionalConsumer />
	<Toolbar.Root orientation="vertical">
		<OptionalConsumer />
	</Toolbar.Root>
</div>
