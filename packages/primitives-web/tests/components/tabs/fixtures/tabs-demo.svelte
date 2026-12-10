<!--
	Tabs.Root (`root`) with a List (`list`) of `tabs`, an Indicator and `panels`; `direction`,
	`outside` buttons, a `binding` with `setters`, `fixedValue` (a value that declines changes).
-->
<script lang="ts" module>
	export type PartSpec = {
		key?: string;
		show?: boolean;
		props?: Record<string, unknown>;
		text?: string;
		/** A tab rendered through a `<button>`, a natively disabled `<button>`, or an `<a href>`. */
		render?: "button" | "disabled-button" | "anchor";
		href?: string;
	};

	export type TabsFixtureProps = {
		root?: Record<string, unknown>;
		list?: Record<string, unknown> | false;
		tabs?: PartSpec[];
		panels?: PartSpec[];
		indicator?: Record<string, unknown> | false;
		direction?: "ltr" | "rtl";
		binding?: boolean;
		initial?: unknown;
		fixedValue?: unknown;
		setters?: Record<string, unknown>;
		outside?: boolean;
		/** A stylesheet rendered before the tabs. */
		css?: string;
		/** A heading rendered before the tabs, for `aria-labelledby`. */
		heading?: { id: string; text: string };
	};

	/** Parts with these values (and extra props), in order. */
	export const parts = (values: unknown[], props: Record<string, unknown> = {}): PartSpec[] =>
		values.map((value) => ({ props: { value, ...props } }));

	/** Parts with text `<prefix> <index>`, the given ones disabled. */
	export const texts = (count: number, prefix: string, disabled: number[] = []): PartSpec[] =>
		Array.from({ length: count }, (_, index) => ({
			text: `${prefix} ${index}`,
			props: disabled.includes(index) ? { disabled: true } : {},
		}));
</script>

<script lang="ts">
	import { DirectionProvider } from "#lib/components/direction-provider/index.js";
	import { Tabs } from "#lib/components/tabs/index.js";

	let {
		root = {},
		list = {},
		tabs = [],
		panels = [],
		indicator = false,
		direction,
		binding = false,
		initial,
		fixedValue,
		setters = {},
		outside = false,
		css,
		heading,
	}: TabsFixtureProps = $props();

	// svelte-ignore state_referenced_locally
	let value = $state(initial);

	/** The bound root value. */
	export function getValue() {
		return value;
	}
</script>

{#snippet content()}
	{#if list}
		<Tabs.List {...list}>
			{#each tabs as spec, index (spec.key ?? index)}
				{#if spec.show !== false}
					{#if spec.render}
						<Tabs.Tab value={index} nativeButton={spec.render !== "anchor"} {...spec.props}>
							{#snippet render({ props, children })}
								{#if spec.render === "anchor"}
									<a {...props} href={spec.href}>{@render children?.()}</a>
								{:else if spec.render === "disabled-button"}
									<button {...props} type="button" disabled>{@render children?.()}</button>
								{:else}
									<button {...props}>{@render children?.()}</button>
								{/if}
							{/snippet}
							{spec.text}
						</Tabs.Tab>
					{:else}
						<Tabs.Tab value={index} {...spec.props}>{spec.text}</Tabs.Tab>
					{/if}
				{/if}
			{/each}
			{#if indicator}
				<Tabs.Indicator {...indicator} />
			{/if}
		</Tabs.List>
	{/if}
	{#each panels as spec, index (spec.key ?? index)}
		{#if spec.show !== false}
			<Tabs.Panel value={index} {...spec.props}>{spec.text}</Tabs.Panel>
		{/if}
	{/each}
{/snippet}

{#snippet tabsRoot()}
	{#if css}
		<!-- eslint-disable-next-line svelte/no-at-html-tags -->
		{@html `<style>${css}</style>`}
	{/if}
	{#if heading}
		<h3 id={heading.id}>{heading.text}</h3>
	{/if}
	{#if outside}
		<button type="button" data-testid="before">Before</button>
	{/if}
	{#if fixedValue !== undefined}
		<Tabs.Root bind:value={() => fixedValue, () => {}} {...root}>{@render content()}</Tabs.Root>
	{:else if binding}
		<Tabs.Root bind:value {...root}>{@render content()}</Tabs.Root>
	{:else}
		<Tabs.Root {...root}>{@render content()}</Tabs.Root>
	{/if}
	{#if outside}
		<button type="button" data-testid="after">After</button>
	{/if}
	{#each Object.entries(setters) as [text, next] (text)}
		<button type="button" onclick={() => (value = next)}>{text}</button>
	{/each}
{/snippet}

{#if direction}
	<DirectionProvider {direction}>{@render tabsRoot()}</DirectionProvider>
{:else}
	{@render tabsRoot()}
{/if}
