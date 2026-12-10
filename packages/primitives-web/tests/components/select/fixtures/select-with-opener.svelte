<!--
  A select whose Root holds, before its Trigger, a child that opens it through the root's context
  as it first attaches. The demo has no place for a child of the Root.
-->
<script lang="ts">
	import { Select } from "#lib/components/select/index.js";

	import SelectOpener from "./select-opener.svelte";

	let { onOpenChange, onInvoke }: { onOpenChange: (open: boolean) => void; onInvoke: () => void } =
		$props();
</script>

<Select.Root {onOpenChange}>
	<SelectOpener {onInvoke} />
	<Select.Trigger />
	<Select.Portal>
		<Select.Positioner>
			<Select.Popup>
				<Select.Item value="alpha">alpha</Select.Item>
			</Select.Popup>
		</Select.Positioner>
	</Select.Portal>
</Select.Root>
