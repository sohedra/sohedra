<!-- Three dialogs, each in the popup of the one before. -->
<script lang="ts">
	import { Dialog, type DialogPopupState, type DialogRootActions } from "../../../../src/index.js";

	let {
		log = [],
		modal = true,
		forceRender = false,
	}: {
		log?: string[];
		modal?: boolean | "trap-focus";
		/** Whether the inner dialogs draw a Backdrop too. */
		forceRender?: boolean;
	} = $props();

	let outer: DialogRootActions | undefined = $state();
	export const closeOuter = () => outer?.close();

	const DEEPEST = 3;
	const wordsOf = ({ nested, nestedDialogOpen }: DialogPopupState) =>
		[nested && "nested", nestedDialogOpen && "inner open"].filter(Boolean).join(", ") || "-";
	const told = (level: number) => (open: boolean, details: { reason: string }) =>
		void log.push(`${level}:${open}:${details.reason}`);
	const keep = (level: number) => (actions: DialogRootActions | undefined) => {
		if (level === 1) {
			outer = actions;
		}
	};
</script>

{#snippet dialog(level: number)}
	<Dialog.Root bind:this={() => undefined, keep(level)} {modal} onOpenChange={told(level)}>
		<Dialog.Trigger id={`trigger ${level}`}><text>Open {level}</text></Dialog.Trigger>
		<Dialog.Portal>
			{#if modal}<Dialog.Backdrop id={`backdrop ${level}`} {forceRender} />{/if}
			<Dialog.Popup id={`popup ${level}`} top={level * 5 - 4} left={level * 8} border>
				{#snippet children({ state })}
					<text id={`state ${level}`}>{wordsOf(state)}</text>
					{#if level < DEEPEST}{@render dialog(level + 1)}{/if}
					<Dialog.Close id={`close ${level}`}><text>Close {level}</text></Dialog.Close>
				{/snippet}
			</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
{/snippet}

{@render dialog(1)}
