<!--
  Switches as a page renders them in Fields, which switch-page leaves out so the server tests read
  the switch alone: labelled by a wrapping label, by a Field.Label wrapping it in an invalid field,
  by a sibling Field.Label, and rendered as a native button.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { Switch } from "#lib/components/switch/index.js";

	let {
		checked = false,
		disabled = false,
		readOnly = false,
		required = false,
	}: { checked?: boolean; disabled?: boolean; readOnly?: boolean; required?: boolean } = $props();
</script>

<label>
	<Switch.Root defaultChecked={checked} {disabled} {readOnly} {required}>
		<Switch.Thumb />
	</Switch.Root>
	Notifications
</label>

<Field.Root invalid>
	<Field.Label>
		<Switch.Root defaultChecked={checked} {disabled}><Switch.Thumb /></Switch.Root>
		Dark mode
	</Field.Label>
	<Field.Error match>Required.</Field.Error>
</Field.Root>

<Field.Root>
	<Switch.Root defaultChecked={checked} {disabled}><Switch.Thumb /></Switch.Root>
	<Field.Label>Auto-save</Field.Label>
</Field.Root>

<Field.Root>
	<Field.Label>Sync</Field.Label>
	<Switch.Root defaultChecked={checked} {disabled} nativeButton>
		<Switch.Thumb />
		{#snippet render({ props, children })}
			<button {...props as Record<string, unknown>}>{@render children?.()}</button>
		{/snippet}
	</Switch.Root>
</Field.Root>
