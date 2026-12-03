<!-- Shows whether the enclosing Root's popup counts as nested in another floating element. -->
<script lang="ts">
	import { DialogRootContext } from "#lib/components/dialog/dialog-context.js";
	import { PopoverRootContext } from "#lib/components/popover/popover-context.js";

	let { id, kind }: { id: string; kind: "dialog" | "popover" } = $props();

	const dialog = DialogRootContext.getOr(null);
	const popover = PopoverRootContext.getOr(null);
	const store = $derived(kind === "dialog" ? dialog?.popup : popover?.popup);
</script>

<span data-testid={id} data-nested={String(store?.nested)}></span>
