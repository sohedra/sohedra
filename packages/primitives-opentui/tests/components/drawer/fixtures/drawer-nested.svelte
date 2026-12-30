<!-- A drawer in another's popup, and one opened from a trigger elsewhere. -->
<script lang="ts">
	import { Drawer, type DrawerPopupState } from "../../../../src/index.js";

	let {
		log = [],
		isInnerBeside = false,
	}: {
		log?: string[];
		/** Whether the inner drawer leaves the outer one the mouse, and stays open then. */
		isInnerBeside?: boolean;
	} = $props();

	export const handle = Drawer.createHandle<string>();

	const told =
		(name: string) =>
		(open: boolean, { reason }: { reason: string }) =>
			void log.push(`${name}:${open}:${reason}`);
	const wordsOf = ({ nested, nestedDrawerOpen, nestedDrawerSwiping }: DrawerPopupState) =>
		[nested && "nested", nestedDrawerOpen && "inner open", nestedDrawerSwiping && "inner dragged"]
			.filter(Boolean)
			.join(", ") || "-";
</script>

{#snippet popup(name: "outer" | "inner")}
	<Drawer.Popup id={`popup ${name}`} height={name === "outer" ? 12 : 8} border>
		{#snippet children({ state })}
			<text id={`grip ${name}`}>====</text>
			<text id={`state ${name}`}>{wordsOf(state)}</text>
			{#if name === "outer"}{@render drawer("inner")}{/if}
			<Drawer.Close id={`close ${name}`}><text>Close</text></Drawer.Close>
		{/snippet}
	</Drawer.Popup>
{/snippet}

{#snippet drawer(name: "outer" | "inner")}
	{const isBeside = $derived(name === "inner" && isInnerBeside)}
	<Drawer.Root
		modal={isBeside ? "trap-focus" : true}
		disablePointerDismissal={isBeside}
		onOpenChange={told(name)}
	>
		<Drawer.Trigger id={`trigger ${name}`}><text>Open {name}</text></Drawer.Trigger>
		<Drawer.Portal>
			{#if isBeside}
				{@render popup(name)}
			{:else}
				<Drawer.Viewport justifyContent="flex-end">{@render popup(name)}</Drawer.Viewport>
			{/if}
		</Drawer.Portal>
	</Drawer.Root>
{/snippet}

{@render drawer("outer")}
<Drawer.Trigger id="detached" {handle} payload="from far"><text>Far</text></Drawer.Trigger>
<Drawer.Root {handle}>
	{#snippet children({ payload })}
		<Drawer.Portal>
			<Drawer.Popup top={4}><text id="payload">{payload}</text></Drawer.Popup>
		</Drawer.Portal>
	{/snippet}
</Drawer.Root>
