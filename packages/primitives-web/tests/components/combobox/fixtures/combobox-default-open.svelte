<!-- A combobox open by default, with a probe beside the input that reports the popup's mount state on its first render. -->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";

	import MountedProbe from "./combobox-mounted-probe.svelte";

	let { onRender }: { onRender: (mounted: boolean) => void } = $props();
</script>

<Combobox.Root defaultOpen>
	<Combobox.Input />
	<MountedProbe {onRender} />
	<Combobox.Portal>
		<Combobox.Positioner>
			<Combobox.Popup>
				<Combobox.List>
					<Combobox.Item value="a">a</Combobox.Item>
				</Combobox.List>
			</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
</Combobox.Root>
