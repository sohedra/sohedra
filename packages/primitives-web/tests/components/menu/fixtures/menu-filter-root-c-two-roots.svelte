<!-- "renders the trigger as often as a plain menu on mount": a plain and a filterable trigger. -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
</script>

<Menu.Root>
	<Menu.Trigger>Plain</Menu.Trigger>
</Menu.Root>
<Menu.FilterProvider>
	<Menu.Root>
		<Menu.Trigger>Filterable</Menu.Trigger>
	</Menu.Root>
</Menu.FilterProvider>
