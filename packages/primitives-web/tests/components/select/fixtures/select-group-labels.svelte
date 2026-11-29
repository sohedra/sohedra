<!--
  An open select whose one group holds the labels `labels` names, in order. The demo renders one
  label per group and a new group for each new `groups` entry; these cases keep one group while its
  labels come, go and overlap.
-->
<script lang="ts">
	import { Select } from "#lib/components/select/index.js";
	import type { SelectGroupLabelProps } from "#lib/components/select/select-types.js";

	let {
		labels = [],
		labelProps = {},
	}: {
		/** The group's labels: each one's text, and its own id when it has one. */
		labels?: { id?: string; text: string }[];
		/** The props of every label. */
		labelProps?: Partial<SelectGroupLabelProps>;
	} = $props();
</script>

<Select.Root open>
	<Select.Group>
		{#each labels as label (label.id ?? label.text)}
			<Select.GroupLabel id={label.id} {...labelProps}>{label.text}</Select.GroupLabel>
		{/each}
	</Select.Group>
</Select.Root>
