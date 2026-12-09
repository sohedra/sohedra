<!-- The in-form fixture with its Input rendered through an Input part, for the field-control suite. -->
<script lang="ts">
	import type { ComponentProps } from "svelte";

	import PasswordFieldInForm from "./password-field-in-form.svelte";

	let props: ComponentProps<typeof PasswordFieldInForm> = $props();
</script>

<PasswordFieldInForm {...props} viaInput />
