<script lang="ts">
	import { Toolbar, type ToolbarButtonProps } from "../../../../src/index.js";

	let { name, ...rest }: Omit<ToolbarButtonProps, "children"> & { name: string } = $props();
</script>

<Toolbar.Button data-testid={name} class="tool" {...rest}><text>{name}</text></Toolbar.Button>

<style>
	:global {
		.tool {
			padding: 8px;
		}
		.tool.ui-disabled {
			opacity: 0.4;
		}
	}
</style>
