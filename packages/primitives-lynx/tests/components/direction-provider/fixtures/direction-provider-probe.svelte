<script lang="ts">
	import { useDirection } from "../../../../src/index.js";

	let { name }: { name: string } = $props();

	const direction = useDirection();
</script>

<text data-testid={name}>{direction.current}</text>
