<!-- Hands the surrounding field's `commit` to the test. -->
<script lang="ts">
	import { FieldRootContext } from "#lib/foundation/form/index.js";

	let { onCommit }: { onCommit: (commit: (value: unknown) => Promise<void>) => void } = $props();

	// svelte-ignore state_referenced_locally
	onCommit(FieldRootContext.get("FieldCommitReader").commit);
</script>
