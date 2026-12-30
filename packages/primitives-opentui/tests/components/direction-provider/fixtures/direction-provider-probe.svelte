<script lang="ts">
	import { useDirection } from "../../../../src/index.js";

	const direction = useDirection();
</script>

<text>{direction.current}</text>
