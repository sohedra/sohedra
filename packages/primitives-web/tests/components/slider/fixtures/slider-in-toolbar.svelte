<!--
	A Slider (value 20, large step 10) between two Toolbar.Buttons, in a Toolbar.Root that takes
	`onkeydown`.
-->
<script lang="ts">
	import { Slider } from "#lib/components/slider/index.js";
	import { Toolbar } from "#lib/components/toolbar/index.js";

	let {
		onkeydown,
		onValueChange,
	}: {
		onkeydown?: (event: KeyboardEvent) => void;
		onValueChange?: (value: number | readonly number[]) => void;
	} = $props();
</script>

<Toolbar.Root {onkeydown}>
	<Toolbar.Button>Before</Toolbar.Button>
	<Slider.Root defaultValue={20} largeStep={10} {onValueChange}>
		<Slider.Control>
			<Slider.Thumb />
		</Slider.Control>
	</Slider.Root>
	<Toolbar.Button>After</Toolbar.Button>
</Toolbar.Root>
