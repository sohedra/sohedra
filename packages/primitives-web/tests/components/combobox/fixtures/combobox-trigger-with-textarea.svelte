<!--
  A combobox with a Trigger ("Open") and, after it, a `<textarea aria-label="notes">`, and no
  Input or popup.
-->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";
</script>

<Combobox.Root>
	<Combobox.Trigger>Open</Combobox.Trigger>
	<textarea aria-label="notes"></textarea>
</Combobox.Root>
