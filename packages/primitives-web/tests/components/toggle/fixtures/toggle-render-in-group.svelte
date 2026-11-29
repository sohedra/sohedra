<!--
	`<ToggleGroup defaultValue={['left']}><Toggle value="left" render={…} /></ToggleGroup>`:
	the render snippet reports the props it receives.
-->
<script lang="ts">
	import { ToggleGroup } from "#lib/components/toggle-group/index.js";
	import { Toggle } from "#lib/components/toggle/index.js";

	let { onRenderProps }: { onRenderProps: (props: object) => void } = $props();
</script>

<ToggleGroup defaultValue={["left"]}>
	<Toggle value="left">
		{#snippet render({ props })}
			{onRenderProps(props)}
			<button {...props}></button>
		{/snippet}
	</Toggle>
</ToggleGroup>
