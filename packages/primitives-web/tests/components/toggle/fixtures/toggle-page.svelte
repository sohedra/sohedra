<!-- Toggles as a page renders them, for the axe checks: named by text and by `aria-label`. -->
<script lang="ts">
	import { Toggle } from "#lib/components/toggle/index.js";

	let { pressed = false, disabled = false }: { pressed?: boolean; disabled?: boolean } = $props();
</script>

<Toggle defaultPressed={pressed} {disabled}>Bold</Toggle>
<Toggle defaultPressed={pressed} {disabled} aria-label="Italic"
	><span aria-hidden="true">I</span></Toggle
>
