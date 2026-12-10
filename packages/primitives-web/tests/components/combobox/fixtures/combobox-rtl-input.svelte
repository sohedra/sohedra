<!--
  A combobox with only an Input (`defaultInputValue`) inside a right-to-left DirectionProvider.
-->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";
	import { DirectionProvider } from "#lib/components/direction-provider/index.js";

	let { defaultInputValue }: { defaultInputValue: string } = $props();
</script>

<DirectionProvider direction="rtl">
	<Combobox.Root {defaultInputValue}>
		<Combobox.Input />
	</Combobox.Root>
</DirectionProvider>
