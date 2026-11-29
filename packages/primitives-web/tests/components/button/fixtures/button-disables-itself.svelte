<!--
  A focusable-when-disabled Button that disables itself when clicked: the demo's props can't change
  inside the click that the test makes.
-->
<script lang="ts">
	import { Button } from "#lib/components/button/index.js";

	let { onClick }: { onClick: (event: MouseEvent) => void } = $props();
	let disabled = $state(false);
</script>

<Button
	{disabled}
	focusableWhenDisabled
	onclick={(event) => {
		onClick(event);
		disabled = true;
	}}
>
	Save
</Button>
