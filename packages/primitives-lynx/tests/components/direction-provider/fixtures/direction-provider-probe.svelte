<!-- Shows what useDirection reads where it is placed. -->
<script lang="ts">
	import { useDirection } from "../../../../src/components/direction-provider/index.js";

	const direction = useDirection();
</script>

<text data-testid="direction">{direction.current}</text>
