<!--
  A checkbox in Field.Root (`data-testid="root"`) that an attachment focuses as it mounts, before
  the test can act.
-->
<script lang="ts">
	import CheckboxRoot from "#lib/components/checkbox/checkbox-root.svelte";
	import { Field } from "#lib/components/field/index.js";
</script>

<Field.Root data-testid="root">
	<CheckboxRoot {@attach (element: HTMLElement) => element.focus()} />
</Field.Root>
