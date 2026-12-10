<!--
  Reaches the surrounding Field.Root's context, for what no rendered part shows: `counts` counts its
  registerControl, focus and blur calls (place the probe before the control), and `onCommit` receives
  its validation `commit`.
-->
<script lang="ts">
	import { FieldRootContext } from "#lib/foundation/form/index.js";

	let {
		counts,
		onCommit,
	}: {
		counts?: Record<string, number>;
		onCommit?: (commit: (value: unknown) => Promise<void>) => void;
	} = $props();

	const field = FieldRootContext.get("FieldContextProbe");

	// svelte-ignore state_referenced_locally
	if (counts) {
		const calls = field as unknown as Record<string, (...args: unknown[]) => unknown>;
		for (const key of ["registerControl", "focus", "blur"]) {
			const original = calls[key]!;
			calls[key] = (...args: unknown[]) => {
				counts[key] = (counts[key] ?? 0) + 1;
				return original(...args);
			};
		}
	}

	// svelte-ignore state_referenced_locally
	onCommit?.(field.commit);
</script>
