<!--
  Field.Description and Field.Error replaced through `render` snippets that place the part's
  content; the demo renders every part as it is.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
</script>

<Field.Root validationMode="onChange" validate={(value) => (value === "bad" ? "Bad value" : null)}>
	<Field.Control data-testid="control" />
	<Field.Description data-testid="description">
		About the field
		{#snippet render({ props, children })}
			<span {...props}>{@render children?.()}</span>
		{/snippet}
	</Field.Description>
	<Field.Error data-testid="error">
		{#snippet render({ props, children })}
			<p {...props}>{@render children?.()}</p>
		{/snippet}
	</Field.Error>
</Field.Root>
