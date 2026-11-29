<!--
  A select whose one item sits right in the Positioner, with no Popup and no Portal: the demo
  always renders both.
-->
<script lang="ts">
	import { Select } from "#lib/components/select/index.js";
</script>

<Select.Root>
	<Select.Trigger><Select.Value data-testid="value" /></Select.Trigger>
	<Select.Positioner data-testid="positioner">
		<Select.Item value="one">one</Select.Item>
	</Select.Positioner>
</Select.Root>
