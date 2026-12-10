<!--
  The "does not re-render inactive detached triggers" tree: two detached triggers (the second
  through a `render` snippet) and a handle-backed Root whose popup has a Close button.
-->
<script lang="ts">
	import { AlertDialog } from "#lib/components/alert-dialog/index.js";

	const handle = AlertDialog.createHandle();
</script>

<div>
	<AlertDialog.Trigger {handle} id="trigger-1">Trigger 1</AlertDialog.Trigger>
	<AlertDialog.Trigger {handle} id="trigger-2">
		{#snippet render({ props, children })}
			<button {...props}>{@render children?.()}</button>
		{/snippet}
		Trigger 2
	</AlertDialog.Trigger>
	<AlertDialog.Root {handle}>
		<AlertDialog.Portal>
			<AlertDialog.Popup data-testid="popup">
				<AlertDialog.Close>Close</AlertDialog.Close>
			</AlertDialog.Popup>
		</AlertDialog.Portal>
	</AlertDialog.Root>
</div>
