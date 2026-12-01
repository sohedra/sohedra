<!-- Tabs inside a Popover's or a Dialog's popup (`kind`), opened by an "Open" trigger. -->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";
	import { Popover } from "#lib/components/popover/index.js";
	import { Tabs } from "#lib/components/tabs/index.js";

	let { kind }: { kind: "popover" | "dialog" } = $props();
</script>

{#snippet tabs()}
	<Tabs.Root defaultValue="overview">
		<Tabs.List>
			<Tabs.Tab value="overview">Overview</Tabs.Tab>
			<Tabs.Tab value="projects">Projects</Tabs.Tab>
			<Tabs.Tab value="account">Account</Tabs.Tab>
		</Tabs.List>
		<Tabs.Panel value="overview" />
		<Tabs.Panel value="projects" />
		<Tabs.Panel value="account" />
	</Tabs.Root>
{/snippet}

{#if kind === "popover"}
	<Popover.Root>
		<Popover.Trigger>Open</Popover.Trigger>
		<Popover.Portal>
			<Popover.Positioner sideOffset={8}>
				<Popover.Popup>{@render tabs()}</Popover.Popup>
			</Popover.Positioner>
		</Popover.Portal>
	</Popover.Root>
{:else}
	<Dialog.Root>
		<Dialog.Trigger>Open</Dialog.Trigger>
		<Dialog.Portal>
			<Dialog.Popup>{@render tabs()}</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
{/if}
