<!--
  The Trigger tests' trees by `variant`: `disabled`, `overview`, `handbook`, `no-content`, `switch`,
  `rapid` (sized panels), `drops-trigger` (`navigate()` replaces A's trigger with a link) and
  `sweep` (A and B in a kept-mounted portal).
-->
<script lang="ts">
	import { DirectionProvider } from "#lib/components/direction-provider/index.js";
	import { NavigationMenu } from "#lib/components/navigation-menu/index.js";

	let {
		variant,
		orientation = "horizontal",
		direction = "ltr",
	}: {
		variant:
			| "disabled"
			| "overview"
			| "handbook"
			| "no-content"
			| "switch"
			| "rapid"
			| "drops-trigger"
			| "sweep";
		orientation?: "horizontal" | "vertical";
		direction?: "ltr" | "rtl";
	} = $props();

	let disabled = $state(true);
	let expanded = $state(false);
	let value: string | null = $state(null);
	let aIsActive = $state(false);

	export function navigate() {
		value = null;
		aIsActive = true;
	}
</script>

{#snippet popup(testId?: string)}
	<NavigationMenu.Portal keepMounted={variant === "sweep"}>
		<NavigationMenu.Positioner data-testid={testId}>
			<!-- A fixed line height: the tests measure 18px per link, which a system's default font
				would change (Linux's WebKit draws a line about 1px taller). -->
			<NavigationMenu.Popup
				data-testid={variant === "rapid" ? "popup-root" : undefined}
				class={variant === "rapid" ? "test-navigation-menu-popup" : undefined}
				style="font-size: 16px; line-height: 18px"
			>
				<NavigationMenu.Viewport />
			</NavigationMenu.Popup>
		</NavigationMenu.Positioner>
	</NavigationMenu.Portal>
{/snippet}

<svelte:head>
	{#if variant === "rapid"}
		<style>
			.test-navigation-menu-popup {
				transition:
					width 350ms cubic-bezier(0.22, 1, 0.36, 1),
					height 350ms cubic-bezier(0.22, 1, 0.36, 1);
				width: var(--popup-width);
				height: var(--popup-height);
			}
		</style>
	{/if}
</svelte:head>

{#if variant === "disabled"}
	<div>
		<NavigationMenu.Root>
			<NavigationMenu.List>
				<NavigationMenu.Item>
					<NavigationMenu.Trigger {disabled} data-testid="trigger">Overview</NavigationMenu.Trigger>
				</NavigationMenu.Item>
			</NavigationMenu.List>
		</NavigationMenu.Root>
		<button type="button" onclick={() => (disabled = false)}>enable</button>
	</div>
{:else if variant === "overview"}
	<DirectionProvider {direction}>
		<NavigationMenu.Root {orientation}>
			<NavigationMenu.List>
				<NavigationMenu.Item>
					<NavigationMenu.Trigger>Overview</NavigationMenu.Trigger>
					<NavigationMenu.Content>
						<NavigationMenu.Link href="#quick-start">Quick Start</NavigationMenu.Link>
					</NavigationMenu.Content>
				</NavigationMenu.Item>
			</NavigationMenu.List>
			{@render popup()}
		</NavigationMenu.Root>
	</DirectionProvider>
{:else if variant === "handbook"}
	<NavigationMenu.Root>
		<NavigationMenu.List>
			<NavigationMenu.Item>
				<NavigationMenu.Trigger>Overview</NavigationMenu.Trigger>
				<NavigationMenu.Content>
					<NavigationMenu.Link href="#">Quick Start</NavigationMenu.Link>
				</NavigationMenu.Content>
			</NavigationMenu.Item>
			<NavigationMenu.Item>
				<NavigationMenu.Trigger>Handbook</NavigationMenu.Trigger>
				<NavigationMenu.Content>
					<NavigationMenu.Link href="#">Styling Sohedra components</NavigationMenu.Link>
				</NavigationMenu.Content>
				<NavigationMenu.Content>
					<NavigationMenu.Link href="#">Second Link</NavigationMenu.Link>
				</NavigationMenu.Content>
			</NavigationMenu.Item>
		</NavigationMenu.List>
		{@render popup("positioner")}
	</NavigationMenu.Root>
{:else if variant === "no-content"}
	<NavigationMenu.Root>
		<NavigationMenu.List>
			<NavigationMenu.Item>
				<NavigationMenu.Trigger>noContent</NavigationMenu.Trigger>
			</NavigationMenu.Item>
			<NavigationMenu.Item>
				<NavigationMenu.Trigger>withContent</NavigationMenu.Trigger>
				<NavigationMenu.Content>
					<NavigationMenu.Link href="#">Styling Sohedra components</NavigationMenu.Link>
				</NavigationMenu.Content>
			</NavigationMenu.Item>
		</NavigationMenu.List>
		{@render popup("positioner")}
	</NavigationMenu.Root>
{:else if variant === "switch"}
	<NavigationMenu.Root>
		<NavigationMenu.List style="display: flex">
			<NavigationMenu.Item>
				<NavigationMenu.Trigger>Overview</NavigationMenu.Trigger>
				<NavigationMenu.Content>
					<NavigationMenu.Link href="#">Overview Link</NavigationMenu.Link>
				</NavigationMenu.Content>
			</NavigationMenu.Item>
			<NavigationMenu.Item>
				<NavigationMenu.Trigger>Handbook</NavigationMenu.Trigger>
				<NavigationMenu.Content>
					<NavigationMenu.Link href="#">Handbook Link</NavigationMenu.Link>
				</NavigationMenu.Content>
			</NavigationMenu.Item>
		</NavigationMenu.List>
		{@render popup("positioner")}
	</NavigationMenu.Root>
{:else if variant === "rapid"}
	<NavigationMenu.Root>
		<NavigationMenu.List style="display: flex">
			<NavigationMenu.Item value="product">
				<NavigationMenu.Trigger>Product</NavigationMenu.Trigger>
				<NavigationMenu.Content>
					<div>
						<button type="button" onclick={() => (expanded = true)}>Expand Product</button>
						{#if expanded}
							<div style="width: 760px; height: 460px">Expanded product panel</div>
						{:else}
							<div style="width: 700px; height: 420px">Product panel</div>
						{/if}
					</div>
				</NavigationMenu.Content>
			</NavigationMenu.Item>
			<NavigationMenu.Item value="solutions">
				<NavigationMenu.Trigger>Solutions</NavigationMenu.Trigger>
				<NavigationMenu.Content>
					<div style="width: 500px; height: 320px">Solutions panel</div>
				</NavigationMenu.Content>
			</NavigationMenu.Item>
		</NavigationMenu.List>
		{@render popup()}
	</NavigationMenu.Root>
{:else}
	<NavigationMenu.Root bind:value>
		<NavigationMenu.List data-testid="list">
			{#if aIsActive}
				<NavigationMenu.Item value="a">
					<a href="#a">A active</a>
				</NavigationMenu.Item>
			{:else}
				<NavigationMenu.Item value="a">
					<NavigationMenu.Trigger>A</NavigationMenu.Trigger>
					<NavigationMenu.Content>
						<NavigationMenu.Link href="#a">A link</NavigationMenu.Link>
					</NavigationMenu.Content>
				</NavigationMenu.Item>
			{/if}
			<NavigationMenu.Item value="b">
				<NavigationMenu.Trigger>B</NavigationMenu.Trigger>
				<NavigationMenu.Content>
					<NavigationMenu.Link href="#b">B link</NavigationMenu.Link>
				</NavigationMenu.Content>
			</NavigationMenu.Item>
		</NavigationMenu.List>
		{@render popup()}
	</NavigationMenu.Root>
{/if}
