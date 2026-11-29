<!-- A Toggle whose `pressed` a checkbox controls. -->
<script lang="ts">
	import { Toggle } from "#lib/components/toggle/index.js";

	let pressed = $state(false);
</script>

<div>
	<input type="checkbox" checked={pressed} onchange={() => (pressed = !pressed)} />
	<Toggle {pressed} />
</div>
