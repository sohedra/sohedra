<!-- The in-field fixture with its Input rendered through an Input part, for the field-control suite. -->
<script lang="ts">
	import type { ComponentProps } from "svelte";

	import PasswordFieldInField from "./password-field-in-field.svelte";

	let props: ComponentProps<typeof PasswordFieldInField> = $props();
</script>

<PasswordFieldInField {...props} viaInput />
