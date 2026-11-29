<!--
	The server-rendered tree of the "server-side rendering" case: an initially open Panel whose
	keyframe open animation comes from its inline style.
-->
<script lang="ts">
	import { Accordion } from "#lib/components/accordion/index.js";
</script>

<Accordion.Root defaultValue={[0]}>
	<Accordion.Item value={0}>
		<Accordion.Header>
			<Accordion.Trigger>Trigger</Accordion.Trigger>
		</Accordion.Header>
		<Accordion.Panel
			data-testid="panel"
			style="animation-duration: 100ms; animation-name: panel-slide-down; animation-timing-function: linear"
		>
			This is panel content
		</Accordion.Panel>
	</Accordion.Item>
</Accordion.Root>
