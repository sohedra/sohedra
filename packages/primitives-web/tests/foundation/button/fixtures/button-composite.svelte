<!--
	Composite buttons by `scenario`: a Toolbar.Button as a `<span>`, a native one in a form, or one
	rendering a Menu.Trigger, a Switch or a Checkbox (composite inside a toolbar), or a Tabs.Tab as a
	`<span>`. Button's demo has no toolbar.
-->
<script lang="ts">
	import { Checkbox } from "#lib/components/checkbox/index.js";
	import { Menu } from "#lib/components/menu/index.js";
	import { Switch } from "#lib/components/switch/index.js";
	import { Tabs } from "#lib/components/tabs/index.js";
	import { Toolbar } from "#lib/components/toolbar/index.js";

	let {
		scenario,
		buttonProps = {},
		innerProps = {},
		onSubmit,
		onReset,
	}: {
		scenario: "span" | "submit" | "reset" | "menu" | "switch" | "checkbox" | "tab";
		buttonProps?: Record<string, unknown>;
		innerProps?: Record<string, unknown>;
		onSubmit?: (event: SubmitEvent) => void;
		onReset?: (event: Event) => void;
	} = $props();

	// The render props are typed as attributes, narrower than some parts' props.
	const untyped = (props: object): object => props;
	const SIZE = "display: inline-block; width: 24px; height: 16px";
</script>

{#if scenario === "tab"}
	<Tabs.Root defaultValue="one">
		<Tabs.List>
			<Tabs.Tab value="one" nativeButton={false} {...buttonProps}>
				{#snippet render({ props })}
					<span {...props}>One</span>
				{/snippet}
			</Tabs.Tab>
		</Tabs.List>
	</Tabs.Root>
{:else if scenario === "submit" || scenario === "reset"}
	<form onsubmit={onSubmit} onreset={onReset}>
		<Toolbar.Root>
			<Toolbar.Button type={scenario} {...buttonProps}
				>{scenario === "submit" ? "Submit" : "Reset"}</Toolbar.Button
			>
		</Toolbar.Root>
	</form>
{:else}
	<Toolbar.Root>
		{#if scenario === "span"}
			<Toolbar.Button nativeButton={false} {...buttonProps}>
				{#snippet render({ props })}
					<span {...props}>Save</span>
				{/snippet}
			</Toolbar.Button>
		{:else if scenario === "menu"}
			<Menu.Root>
				<Toolbar.Button nativeButton={false} {...buttonProps}>
					{#snippet render({ props })}
						<Menu.Trigger {...untyped(props)} nativeButton={false} {...innerProps}>
							{#snippet render({ props: triggerProps })}
								<span {...triggerProps}>Toggle</span>
							{/snippet}
						</Menu.Trigger>
					{/snippet}
				</Toolbar.Button>
				<Menu.Portal>
					<Menu.Positioner>
						<Menu.Popup>
							<Menu.Item>One</Menu.Item>
						</Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
		{:else if scenario === "switch"}
			<Toolbar.Button nativeButton={false} style={SIZE} {...buttonProps}>
				{#snippet render({ props })}
					<Switch.Root {...untyped(props)} {...innerProps} />
				{/snippet}
			</Toolbar.Button>
		{:else if scenario === "checkbox"}
			<Toolbar.Button nativeButton={false} style={SIZE} {...buttonProps}>
				{#snippet render({ props })}
					<Checkbox.Root {...untyped(props)} {...innerProps} />
				{/snippet}
			</Toolbar.Button>
		{/if}
	</Toolbar.Root>
{/if}
