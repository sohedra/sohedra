<!--
  A switch bound to a `$state` inside Field.Root, and a button outside the field that toggles the
  state ("Toggle externally"): a binding needs state of the parent's own, which switch-in-field's
  props can't give.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import type { SwitchRootProps } from "#lib/components/switch/index.js";
	import SwitchRoot from "#lib/components/switch/switch-root.svelte";

	let { root = {}, ...rest }: { root?: Record<string, unknown> } & SwitchRootProps = $props();

	let checked = $state(false);
</script>

<Field.Root {...root}>
	<SwitchRoot bind:checked {...rest} />
</Field.Root>
<button type="button" onclick={() => (checked = !checked)}>Toggle externally</button>
