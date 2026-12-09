<!-- Reads the menubar context as a menubar part does: required, so it throws outside one. -->
<script lang="ts">
	import { MenubarContext } from "#lib/components/menubar/menubar-context.js";

	MenubarContext.get("Menu.Trigger");
</script>
