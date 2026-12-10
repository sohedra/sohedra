<!-- Shows what useDirection reads where it is placed. -->
<script lang="ts">
	import { useDirection } from "#lib/components/direction-provider/index.js";

	const direction = useDirection();
</script>

<span data-testid="direction">{direction.current}</span>
