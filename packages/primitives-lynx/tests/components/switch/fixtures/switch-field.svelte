<!-- A switch whose field validates it as it is left. -->
<script lang="ts">
	import {
		Field,
		Switch,
		type FieldRootProps,
		type SwitchRootProps,
	} from "../../../../src/index.js";

	let {
		validate,
		...control
	}: SwitchRootProps & { validate?: NonNullable<FieldRootProps["validate"]> } = $props();
</script>

<Field.Root {validate} validationMode="onBlur">
	<Switch.Root data-testid="switch" {...control} />
	<Field.Error data-testid="missing" match="valueMissing">Turn it on</Field.Error>
	<Field.Error data-testid="error" match="customError" />
</Field.Root>
