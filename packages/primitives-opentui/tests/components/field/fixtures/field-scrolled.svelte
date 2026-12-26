<!-- A text field and its label in a scrollbox, which takes focus itself. -->
<script lang="ts">
	import { Field } from "../../../../src/index.js";
</script>

<scrollbox id="around" height={6}>
	<Field.Root>
		<Field.Label id="label"><text>Name</text></Field.Label>
		<Field.Control id="control" width={20} />
	</Field.Root>
</scrollbox>
