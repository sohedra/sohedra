<!--
  An open select whose scroll arrow sits right in the Positioner, with no Popup to scroll: the demo
  always renders a Popup around its scroll arrows.
-->
<script lang="ts">
	import { Select } from "#lib/components/select/index.js";
</script>

<Select.Root open>
	<Select.Trigger>Open</Select.Trigger>
	<Select.Portal>
		<Select.Positioner alignItemWithTrigger={false}>
			<Select.ScrollDownArrow keepMounted data-testid="scroll-down" />
		</Select.Positioner>
	</Select.Portal>
</Select.Root>
