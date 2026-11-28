<!-- Counts calls to the surrounding field's attachControl/focus/blur (place before the control). -->
<script lang="ts">
	import { FieldRootContext } from "#lib/foundation/form/index.js";

	let { counts }: { counts: Record<string, number> } = $props();

	const field = FieldRootContext.get("FieldCallCounter") as unknown as Record<
		string,
		(...args: unknown[]) => unknown
	>;
	for (const key of ["attachControl", "focus", "blur"]) {
		const original = field[key];
		field[key] = (...args: unknown[]) => {
			counts[key] = (counts[key] ?? 0) + 1;
			return original(...args);
		};
	}
</script>
