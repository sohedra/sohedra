<script lang="ts">
	import { Button, keepPage, Select } from "../../../../src/index.js";

	let asked = $state(0);
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Select.Root>
		<Select.Label class="label">
			<text>Paper</text>
			<Button class="help" data-testid="help" ontap={() => (asked += 1)}>
				<text>Asked {asked} times</text>
			</Button>
		</Select.Label>
		<Select.Trigger data-testid="trigger"><Select.Value placeholder="A4" /></Select.Trigger>
	</Select.Root>
</scroll-view>

<style>
	:global {
		.label {
			display: flex;
			flex-direction: row;
		}
		.help {
			width: 32px;
			height: 32px;
		}
	}
</style>
