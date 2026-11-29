<!-- DrawerIndent.test.tsx's and DrawerIndentBackground.test.tsx's `TestCase`; `provider: false` renders the parts alone. -->
<script lang="ts">
	import { Drawer } from "#lib/components/drawer/index.js";

	let { open = false, provider = true }: { open?: boolean; provider?: boolean } = $props();
</script>

{#if provider}
	<Drawer.Provider>
		<Drawer.IndentBackground data-testid="bg" />
		<Drawer.Indent data-testid="indent">
			<Drawer.Root {open}>
				<Drawer.Trigger>Open</Drawer.Trigger>
			</Drawer.Root>
		</Drawer.Indent>
	</Drawer.Provider>
{:else}
	<Drawer.Indent data-testid="indent" />
	<Drawer.IndentBackground data-testid="bg" />
{/if}
