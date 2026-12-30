<script lang="ts">
	import { keepPage, Toolbar } from "../../../../src/index.js";
	import AppCombobox from "./app-combobox.svelte";
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Toolbar.Root>
		<Toolbar.Button data-testid="back"><text>Back</text></Toolbar.Button>
		<AppCombobox />
		<Toolbar.Button data-testid="next"><text>Next</text></Toolbar.Button>
	</Toolbar.Root>
</scroll-view>
