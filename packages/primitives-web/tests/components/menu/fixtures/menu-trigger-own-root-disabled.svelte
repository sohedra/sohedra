<!--
  A Menu.Root with its own trigger and a detached trigger inside it whose handle belongs to a second
  (popup-less) Root; `outerDisabled` disables the first Root and the second gets the opposite.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let { outerDisabled }: { outerDisabled: boolean } = $props();

	const handle = Menu.createHandle();
</script>

<Menu.Root disabled={outerDisabled}>
	<Menu.Trigger>Outer</Menu.Trigger>
	<Menu.Trigger {handle}>Detached</Menu.Trigger>
</Menu.Root>
<Menu.Root {handle} disabled={!outerDisabled} />
