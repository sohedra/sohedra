<!-- A non-native Field.Label (a `<div>`) and a Field.Control, for mounting into shadow roots. -->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
</script>

<Field.Root>
	<Field.Label nativeLabel={false} data-testid="label">
		Name
		{#snippet render({ props, children })}
			<div {...props}>{@render children?.()}</div>
		{/snippet}
	</Field.Label>
	<Field.Control data-testid="control" />
</Field.Root>
