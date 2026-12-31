<!-- The Combobox.Status and Combobox.Empty a11y trees: a combobox (`items`, `rootProps`) with an Input and, in its popup, a Status (`part: "status"`, before a List with item a) or an Empty… -->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	let {
		part,
		text,
		custom = false,
		items,
		rootProps = {},
	}: {
		part: "status" | "empty";
		text?: string;
		custom?: boolean;
		items?: string[];
		rootProps?: Record<string, unknown>;
	} = $props();
</script>

{#snippet paragraph({ props, children }: RenderSnippetProps<unknown>)}
	<p {...props} data-testid="custom-{part}">{@render children?.()}</p>
{/snippet}

{#snippet content()}{#if text !== undefined}{text}{/if}{/snippet}

<Combobox.Root {items} {...rootProps}>
	<Combobox.Input data-testid="input" />
	<Combobox.Portal>
		<Combobox.Positioner>
			<Combobox.Popup>
				{#if part === "status"}
					<Combobox.Status
						data-testid={custom ? undefined : "status"}
						render={custom ? paragraph : undefined}
					>
						{@render content()}
					</Combobox.Status>
					<Combobox.List>
						<Combobox.Item value="a">a</Combobox.Item>
					</Combobox.List>
				{:else}
					<Combobox.Empty
						data-testid={custom ? undefined : "empty"}
						render={custom ? paragraph : undefined}
					>
						{@render content()}
					</Combobox.Empty>
					<Combobox.List />
				{/if}
			</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
</Combobox.Root>
