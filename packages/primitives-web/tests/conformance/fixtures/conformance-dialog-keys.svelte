<!--
  The trees of the shared dialog key tests, for Dialog or Drawer: the parts come in as components.
  `standalone` is an open dialog with a text field; `toolbar` puts its trigger in a Toolbar. With
  `inside`, the Portal moves the popup into an element of the tree (in the toolbar for `toolbar`).
-->
<script lang="ts">
	import type { Component } from "svelte";

	import { Toolbar } from "#lib/components/toolbar/index.js";

	// oxlint-disable-next-line typescript/no-explicit-any -- Dialog's and Drawer's parts have unrelated prop types
	type AnyComponent = Component<any>;

	let {
		Root,
		Trigger,
		Portal,
		Viewport,
		Popup,
		scenario,
		inside = false,
	}: {
		Root: AnyComponent;
		Trigger: AnyComponent;
		Portal: AnyComponent;
		Viewport: AnyComponent;
		Popup: AnyComponent;
		scenario: "standalone" | "toolbar";
		inside?: boolean;
	} = $props();

	let container: HTMLElement | null = $state(null);
</script>

{#snippet editor(target: HTMLElement | null)}
	<Portal container={target ?? undefined}>
		<Viewport>
			<Popup>
				<textarea aria-label="Editor"></textarea>
			</Popup>
		</Viewport>
	</Portal>
{/snippet}

{#if scenario === "standalone"}
	<Root open>
		{@render editor(inside ? container : null)}
	</Root>
	<div bind:this={container}></div>
{:else}
	<Toolbar.Root>
		<Toolbar.Button>First</Toolbar.Button>
		<Root modal={false}>
			<Toolbar.Button>
				{#snippet render({ props, children })}
					<Trigger {...props}>{@render children?.()}</Trigger>
				{/snippet}
				Open
			</Toolbar.Button>
			{@render editor(inside ? container : null)}
		</Root>
		<Toolbar.Button>Last</Toolbar.Button>
		<div bind:this={container}></div>
	</Toolbar.Root>
{/if}
