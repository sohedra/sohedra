<!-- The original's `OptionalToolbarConsumer`: shows the toolbar's orientation, or "outside". -->
<script lang="ts">
	import { ToolbarRootContext } from "#lib/components/toolbar/toolbar-context.js";

	const context = ToolbarRootContext.getOr(null);
</script>

<span>{context?.orientation ?? "outside"}</span>
