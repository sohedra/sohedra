<!-- A disabled collapsible whose trigger renders a `<span>`. -->
<script lang="ts">
	import { Collapsible } from "#lib/components/collapsible/index.js";
</script>

<Collapsible.Root disabled>
	<Collapsible.Trigger nativeButton={false}>
		{#snippet render({ props, children })}<span {...props}>{@render children?.()}</span>{/snippet}
		Trigger
	</Collapsible.Trigger>
</Collapsible.Root>
