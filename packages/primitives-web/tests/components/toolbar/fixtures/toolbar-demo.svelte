<!--
	Toolbar.Root (`root` props) of item specs: buttons, links, inputs (or textareas), separators,
	groups, toggle groups, buttons rendering a Toggle, and buttons outside; `direction` adds a
	DirectionProvider, `dir` a `<div>` with that text direction.
-->
<script lang="ts" module>
	export type ToolbarItemSpec =
		| { kind: "button"; props?: Record<string, unknown>; text?: string }
		| { kind: "toggle-button"; props?: Record<string, unknown>; toggle?: Record<string, unknown> }
		| { kind: "link"; props?: Record<string, unknown>; text?: string }
		| { kind: "input"; props?: Record<string, unknown> }
		| { kind: "textarea"; props?: Record<string, unknown> }
		| { kind: "separator"; props?: Record<string, unknown> }
		| { kind: "group"; props?: Record<string, unknown>; items: ToolbarItemSpec[] }
		| { kind: "toggle-group"; props?: Record<string, unknown>; items: ToolbarItemSpec[] }
		| { kind: "toggle"; props?: Record<string, unknown>; text?: string };
</script>

<script lang="ts">
	import { DirectionProvider } from "#lib/components/direction-provider/index.js";
	import { ToggleGroup } from "#lib/components/toggle-group/index.js";
	import { Toggle } from "#lib/components/toggle/index.js";
	import { Toolbar } from "#lib/components/toolbar/index.js";

	interface Props {
		root?: Record<string, unknown>;
		items?: ToolbarItemSpec[];
		direction?: "ltr" | "rtl";
		/** The `dir` attribute of a `<div>` around the toolbar. */
		dir?: "ltr" | "rtl";
		/** A button after the toolbar, outside it. */
		after?: boolean;
	}

	let { root = {}, items = [], direction, dir, after = false }: Props = $props();
</script>

{#snippet item(spec: ToolbarItemSpec)}
	{#if spec.kind === "button"}
		<Toolbar.Button {...spec.props}>{spec.text}</Toolbar.Button>
	{:else if spec.kind === "toggle-button"}
		<Toolbar.Button {...spec.props}>
			{#snippet render({ props })}
				<Toggle {...props} {...spec.toggle} />
			{/snippet}
		</Toolbar.Button>
	{:else if spec.kind === "link"}
		<Toolbar.Link {...spec.props}>{spec.text}</Toolbar.Link>
	{:else if spec.kind === "input"}
		<Toolbar.Input {...spec.props} />
	{:else if spec.kind === "textarea"}
		<Toolbar.Input {...spec.props}>
			{#snippet render({ props })}
				<textarea {...props}></textarea>
			{/snippet}
		</Toolbar.Input>
	{:else if spec.kind === "separator"}
		<Toolbar.Separator {...spec.props} />
	{:else if spec.kind === "group"}
		<Toolbar.Group {...spec.props}>
			{#each spec.items as child, i (i)}{@render item(child)}{/each}
		</Toolbar.Group>
	{:else if spec.kind === "toggle-group"}
		<ToggleGroup {...spec.props}>
			{#each spec.items as child, i (i)}{@render item(child)}{/each}
		</ToggleGroup>
	{:else if spec.kind === "toggle"}
		<Toggle {...spec.props}>{spec.text}</Toggle>
	{/if}
{/snippet}

{#snippet toolbar()}
	<Toolbar.Root {...root}>
		{#each items as spec, i (i)}{@render item(spec)}{/each}
	</Toolbar.Root>
	{#if after}
		<!-- An explicit tab stop: WebKit leaves a plain button out of the Tab order. -->
		<button type="button" data-testid="after" tabindex="0">after</button>
	{/if}
{/snippet}

{#snippet withDir()}
	{#if dir}
		<div {dir}>{@render toolbar()}</div>
	{:else}
		{@render toolbar()}
	{/if}
{/snippet}

{#if direction}
	<DirectionProvider {direction}>{@render withDir()}</DirectionProvider>
{:else}
	{@render withDir()}
{/if}
