<!-- An open select whose Popup sits right in the Root: the demo always wraps it in a Positioner. -->
<script lang="ts">
	import { Select } from "#lib/components/select/index.js";
</script>

<Select.Root open>
	<Select.Popup />
</Select.Root>
