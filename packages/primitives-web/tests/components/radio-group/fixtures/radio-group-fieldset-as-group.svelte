<!--
  A disabled Fieldset.Root rendered as a RadioGroup (`data-testid="radio-group"`), which receives
  the fieldset's props, `disabled` among them: the group is the fieldset's element.
-->
<script lang="ts">
	import { Fieldset } from "#lib/components/fieldset/index.js";
	import RadioGroup from "#lib/components/radio-group/radio-group.svelte";
</script>

<Fieldset.Root disabled>
	{#snippet render({ props, children })}
		<RadioGroup {...props} data-testid="radio-group">{@render children?.()}</RadioGroup>
	{/snippet}
</Fieldset.Root>
