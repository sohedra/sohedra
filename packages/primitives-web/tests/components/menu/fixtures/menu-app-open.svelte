<!--
  A menu whose `open` the app holds and sets (`setOpen()`), as a parent's state setter does (the
  demo's changes only with a new prop). The app can refuse one reason's writes (`refuseReason`),
  hold its writes (`holdWrites()`), or close the menu from an effect (`closeFrom`).
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type {
		MenuRootChangeEventDetails,
		MenuRootProps,
		MenuTriggerProps,
	} from "#lib/components/menu/menu-types.js";

	let {
		initialOpen = false,
		triggers = ["Trigger"],
		triggerProps = {},
		rootProps = {},
		keepMounted = false,
		refuseReason,
		closeFrom,
		onOpenChange,
	}: {
		initialOpen?: boolean;
		/** The triggers' texts, each a Menu.Trigger inside the Root. */
		triggers?: string[];
		triggerProps?: Partial<MenuTriggerProps>;
		rootProps?: Partial<MenuRootProps<unknown>>;
		keepMounted?: boolean;
		/** A reason whose writes the app drops without canceling them. */
		refuseReason?: string;
		/** The app's effect closes the menu as it mounts (`mount`) or whenever it opens (`open`). */
		closeFrom?: "mount" | "open";
		onOpenChange?: (open: boolean, details: MenuRootChangeEventDetails) => void;
	} = $props();

	// svelte-ignore state_referenced_locally
	let open = $state(initialOpen);
	let held = $state(false);
	let heldOpen = $state<boolean | null>(null);
	let reason: string | undefined;

	/** Sets `open` as the app's own code does. */
	export function setOpen(next: boolean): void {
		open = next;
	}

	/** From now on, the menu's writes are kept in `heldOpen()` instead of applied. */
	export function holdWrites(): void {
		held = true;
	}

	/** The last write held back, or `null`. */
	export function heldOpenValue(): boolean | null {
		return heldOpen;
	}

	function write(next: boolean) {
		if (held) {
			heldOpen = next;
		} else if (reason !== refuseReason) {
			open = next;
		}
	}

	$effect(() => {
		// The app's effect: it closes the menu it finds open, once on mount or on every opening.
		if (closeFrom === "mount" || (closeFrom === "open" && open)) {
			open = false;
		}
	});
</script>

<Menu.Root
	bind:open={() => open, write}
	onOpenChange={(next, details) => {
		reason = details.reason;
		onOpenChange?.(next, details);
	}}
	{...rootProps}
>
	{#each triggers as text (text)}
		<Menu.Trigger {...triggerProps}>{text}</Menu.Trigger>
	{/each}
	<Menu.Portal {keepMounted}>
		<Menu.Positioner>
			<Menu.Popup data-testid="popup">
				<Menu.Item>Item</Menu.Item>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
