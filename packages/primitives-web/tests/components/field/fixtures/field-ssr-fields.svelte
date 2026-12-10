<!--
  Fields for the hydration cases: generated ids, label, description and error links, an autofocused
  control and a bound value must survive hydration. The page has no autofocus, no validator and no
  binding, and its snapshot stays as it is.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { Switch } from "#lib/components/switch/index.js";

	/** Validates fields a and d on change (client only: the server HTML is the same without it). */
	let { validate }: { validate?: (value: unknown) => string | null } = $props();

	let value = $state("server");
</script>

<Field.Root data-testid="root-a" {validate} validationMode="onChange">
	<Field.Label data-testid="label-a">A</Field.Label>
	<Field.Control data-testid="control-a" defaultValue="a" />
	<Field.Description data-testid="description-a">About A</Field.Description>
</Field.Root>
<Field.Root data-testid="root-b" name="b">
	<Field.Control data-testid="control-b" autofocus />
</Field.Root>
<Field.Root data-testid="root-c" invalid>
	<Field.Label data-testid="label-c">C</Field.Label>
	<Switch.Root data-testid="switch-c" />
	<Field.Error data-testid="error-c" match>Error</Field.Error>
</Field.Root>
<Field.Root data-testid="root-d" {validate} validationMode="onChange">
	<Field.Control data-testid="control-d" bind:value />
</Field.Root>
<output data-testid="value-d">{value}</output>
