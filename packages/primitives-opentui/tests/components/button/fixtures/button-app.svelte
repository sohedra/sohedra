<script lang="ts">
	import { Button, type ButtonProps } from "../../../../src/index.js";
	import ButtonStyled from "./button-styled.svelte";

	let {
		log = [],
		save = {},
		disablesItself = false,
	}: {
		log?: string[];
		save?: Partial<ButtonProps>;
		/** Whether the button is disabled once it is pressed, as while the app saves. */
		disablesItself?: boolean;
	} = $props();

	let isSaving = $state(false);
</script>

<box id="page" width="100%" height="100%" alignItems="flex-start">
	<Button id="before"><text>Before</text></Button>
	<ButtonStyled
		id="save"
		label="Save"
		disabled={isSaving}
		onPress={(event) => {
			log.push("name" in event ? event.name : event.type);
			isSaving = disablesItself;
		}}
		{...save}
	/>
	<Button id="after"><text>After</text></Button>
</box>
