<!--
  A Popover below the fold of a tall page whose popup holds an `autofocus` input, which the demo
  cannot do: its content is text. `open` is bindable.
-->
<script lang="ts">
	import { Popover } from "#lib/components/popover/index.js";

	let { keepMounted = false, open = $bindable(false) }: { keepMounted?: boolean; open?: boolean } =
		$props();
</script>

<div style="height: 3000px; padding-top: 1100px">
	<Popover.Root bind:open>
		<Popover.Trigger>Open</Popover.Trigger>
		<Popover.Portal {keepMounted}>
			<Popover.Positioner>
				<Popover.Popup>
					<!-- svelte-ignore a11y_autofocus -->
					<input autofocus aria-label="Name" />
				</Popover.Popup>
			</Popover.Positioner>
		</Popover.Portal>
	</Popover.Root>
</div>
