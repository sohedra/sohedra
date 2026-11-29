<!-- A radio inside a wrapping native label, an ancestor the demo doesn't render, alone in a group. -->
<script lang="ts">
	import RadioGroup from "#lib/components/radio-group/radio-group.svelte";
	import RadioRoot from "#lib/components/radio/radio-root.svelte";

	let { text = "Toggle", ...rest }: { text?: string } & Record<string, unknown> = $props();
</script>

<RadioGroup>
	<label data-testid="label">
		<RadioRoot value="a" {...rest} />
		{text}
	</label>
</RadioGroup>
