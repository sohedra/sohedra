<!-- Field.Error parts for a fixture: one per entry. -->
<script lang="ts" module>
	import type { ValidityFlag } from "@sohedra/primitives-core/foundation/form";

	export type ErrorSpec = {
		/** The error's test id (default `error`). */
		testid?: string;
		match?: boolean | ValidityFlag;
		/** Content shown instead of the field's error message. */
		text?: string;
		/** Other props for the part. */
		props?: Record<string, unknown>;
	};
</script>

<script lang="ts">
	import { Field } from "#lib/components/field/index.js";

	let { errors = [] }: { errors?: ErrorSpec[] } = $props();
</script>

{#each errors as error, index (index)}
	{#if error.text !== undefined}
		<Field.Error data-testid={error.testid ?? "error"} match={error.match} {...error.props}
			>{error.text}</Field.Error
		>
	{:else}
		<Field.Error data-testid={error.testid ?? "error"} match={error.match} {...error.props} />
	{/if}
{/each}
