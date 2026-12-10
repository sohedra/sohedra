<!--
  A trigger whose `oncontextmenu` skips the library's handler. Written inline and unannotated, so
  `pnpm check` guards the handler's type.
-->
<script lang="ts">
	import { ContextMenu } from "#lib/components/context-menu/index.js";
</script>

<ContextMenu.Root>
	<ContextMenu.Trigger
		data-testid="trigger"
		oncontextmenu={(event) => event.preventSohedraHandler()}
	>
		Right click me
	</ContextMenu.Trigger>
</ContextMenu.Root>
