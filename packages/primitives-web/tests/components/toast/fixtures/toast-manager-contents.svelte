<!-- A viewport with one of the tests' lists, their buttons (each gets the manager) and readouts. -->
<script lang="ts" module>
	import type { UseToastManagerReturnValue } from "#lib/components/toast/index.js";

	export interface ManagerButton {
		label: string;
		onclick: (manager: UseToastManagerReturnValue) => void;
	}

	export interface ManagerContentsProps {
		/**
		 * - `list`: toast-list.svelte.
		 * - `title` / `description` / `type` / `promise`: the toast's title (and its type, or its
		 *   description and a Close).
		 * - `limit`: roots whose test id is the title, with a Close (test id `close-<title>`).
		 * - `limit-title`: roots whose test id is the title, with a Title.
		 */
		list?: "list" | "title" | "description" | "type" | "promise" | "limit" | "limit-title";
		/** `false`: no viewport; `"toggle"`: one a "show viewport" button mounts. */
		viewport?: boolean | "toggle";
		buttons?: ManagerButton[];
		/** Renders the buttons inside the viewport, after the list. */
		buttonsInViewport?: boolean;
		/** Renders `toasts.length` (test id `toast-count`). */
		count?: boolean;
		/** Renders each toast's `title`, `transitionStatus` and `updateKey`. */
		fields?: boolean;
	}
</script>

<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	import ToastList from "./toast-list.svelte";

	let {
		list = "list",
		viewport = true,
		buttons = [],
		buttonsInViewport = false,
		count = false,
		fields = false,
	}: ManagerContentsProps = $props();

	const manager = Toast.useToastManager();

	let showViewport = $state(false);
</script>

{#snippet buttonList()}
	{#each buttons as button (button.label)}
		<button type="button" onclick={() => button.onclick(manager)}>{button.label}</button>
	{/each}
{/snippet}

{#snippet viewportContent()}
	<Toast.Viewport>
		{#if list === "list"}
			<ToastList />
		{:else}
			{#each manager.toasts as t (t.id)}
				{#if list === "limit"}
					<Toast.Root toast={t} data-testid={String(t.title)}>
						<Toast.Close data-testid={`close-${t.title}`} />
					</Toast.Root>
				{:else if list === "limit-title"}
					<Toast.Root toast={t} data-testid={String(t.title)}>
						<Toast.Title />
					</Toast.Root>
				{:else}
					<Toast.Root toast={t} data-testid="root">
						{#if list !== "description"}
							<Toast.Title data-testid="title">{t.title}</Toast.Title>
						{/if}
						{#if list === "description" || list === "promise"}
							<Toast.Description data-testid="description">{t.description}</Toast.Description>
						{/if}
						{#if list === "promise"}
							<Toast.Close aria-label="close-press" />
						{/if}
						{#if list === "type" || list === "promise"}
							<span>{t.type}</span>
						{/if}
					</Toast.Root>
				{/if}
			{/each}
		{/if}
		{#if buttonsInViewport}
			{@render buttonList()}
		{/if}
	</Toast.Viewport>
{/snippet}

{#if viewport === true || (viewport === "toggle" && showViewport)}
	{@render viewportContent()}
{/if}
{#if !buttonsInViewport}
	{@render buttonList()}
{/if}
{#if viewport === "toggle"}
	<button type="button" onclick={() => (showViewport = true)}>show viewport</button>
{/if}
{#if count}
	<div data-testid="toast-count">{manager.toasts.length}</div>
{/if}
{#if fields}
	{#each manager.toasts as toast (toast.id)}
		<div data-testid="title-value">{toast.title}</div>
		<div data-testid="transition-status">{toast.transitionStatus}</div>
		<div data-testid="update-key">{toast.updateKey}</div>
	{/each}
{/if}
