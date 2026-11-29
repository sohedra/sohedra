<!--
  The trees of the shared dialog root tests, for Dialog or AlertDialog: the parts come in as
  components and `scenario` picks the tree. The empty `<Popup />` holds a text, since
  Vitest's browser `toBeVisible` needs a non-empty box (jest-dom's doesn't). The Root's actions are the component's `close()` and
  `unmount()`; a handle's tree takes the `handle`.
-->
<script lang="ts">
	import type { Component } from "svelte";

	// oxlint-disable-next-line typescript/no-explicit-any -- Dialog's and AlertDialog's parts have unrelated prop types
	type AnyComponent = Component<any>;
	type RootActions = { close(): void; unmount(): void };
	// oxlint-disable-next-line typescript/no-explicit-any -- see above
	type RootComponent = Component<any, RootActions>;

	let {
		Root,
		Trigger,
		Portal,
		Popup,
		Close,
		scenario,
		rootProps = {},
		handle,
	}: {
		Root: RootComponent;
		Trigger: AnyComponent;
		Portal: AnyComponent;
		Popup: AnyComponent;
		Close: AnyComponent;
		scenario: "trigger-and-close" | "trigger-only" | "default-open" | "payload";
		rootProps?: Record<string, unknown>;
		handle?: unknown;
	} = $props();

	let root: RootActions | undefined = $state();

	/** The Root's `close` action. */
	export function close(): void {
		root?.close();
	}

	/** The Root's `unmount` action. */
	export function unmount(): void {
		root?.unmount();
	}
</script>

{#if scenario === "payload"}
	<div>
		<Trigger {handle} id="trigger-1" payload={1}>Trigger 1</Trigger>
		<Trigger {handle} id="trigger-2" payload={2}>Trigger 2</Trigger>
		<Root bind:this={root} {handle} {...rootProps}>
			{#snippet children({ payload }: { payload: number | undefined })}
				<Portal>
					<Popup data-testid="content">{payload}</Popup>
				</Portal>
			{/snippet}
		</Root>
	</div>
{:else}
	<Root bind:this={root} defaultOpen={scenario === "default-open"} {...rootProps}>
		{#if scenario !== "default-open"}<Trigger>Open</Trigger>{/if}
		<Portal>
			<Popup>
				{#if scenario === "trigger-and-close"}<Close>Close</Close>{:else}Dialog{/if}
			</Popup>
		</Portal>
	</Root>
{/if}
