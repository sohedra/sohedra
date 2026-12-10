<!--
  A disabled Fieldset.Root rendered as a CheckboxGroup, which receives the fieldset's props,
  `disabled` among them: the group is the fieldset's element. One checkbox inside.
-->
<script lang="ts">
	import CheckboxGroup from "#lib/components/checkbox-group/checkbox-group.svelte";
	import CheckboxRoot from "#lib/components/checkbox/checkbox-root.svelte";
	import { Fieldset } from "#lib/components/fieldset/index.js";
</script>

<Fieldset.Root disabled>
	{#snippet render({ props, children })}
		<CheckboxGroup {...props}>{@render children?.()}</CheckboxGroup>
	{/snippet}
	<CheckboxRoot name="apple" data-testid="checkbox" />
</Fieldset.Root>
