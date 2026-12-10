<!--
  A right-to-left DirectionProvider around a composite (Tabs), for the axe checks: the page fixture
  holds a radio group, whose focus lives on its items, not a composite list.
-->
<script lang="ts">
	import { DirectionProvider } from "#lib/components/direction-provider/index.js";
	import { Tabs } from "#lib/components/tabs/index.js";
</script>

<div dir="rtl">
	<DirectionProvider direction="rtl">
		<Tabs.Root defaultValue="one">
			<Tabs.List aria-label="Sections">
				<Tabs.Tab value="one">One</Tabs.Tab>
				<Tabs.Tab value="two">Two</Tabs.Tab>
			</Tabs.List>
			<Tabs.Panel value="one">First</Tabs.Panel>
			<Tabs.Panel value="two">Second</Tabs.Panel>
		</Tabs.Root>
	</DirectionProvider>
</div>
