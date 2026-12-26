<!-- A pressable part, with the button's options and a user's handlers. -->
<script lang="ts">
	import { useButton } from "../../../../src/foundation/button/index.js";
	import { Part, type PartUserProps } from "../../../../src/foundation/kernel/index.js";

	let {
		disabled = false,
		focusableWhenDisabled = false,
		selected = false,
		user = {},
		heard = [],
	}: {
		disabled?: boolean;
		focusableWhenDisabled?: boolean;
		selected?: boolean;
		user?: PartUserProps<object>;
		heard?: string[];
	} = $props();

	const button = useButton(() => ({ disabled, focusableWhenDisabled, selected }));
</script>

<Part
	state={{}}
	data-testid="part"
	ontap={(event) => heard.push(`own ${event.type}`)}
	{user}
	after={button.after}
/>
