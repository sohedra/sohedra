<!-- Triggers that are off and rendered as a toolbar's button and toggle, and a stepper as one more button. -->
<script lang="ts">
	import {
		Button,
		NumberField,
		Popover,
		Toggle,
		ToggleGroup,
		type ToggleProps,
		Toolbar,
		type ToolbarButtonProps,
	} from "../../../../src/index.js";

	let {
		log = [],
		hasFirst = false,
		hasStepper = false,
		disabled = true,
		focusableWhenDisabled,
	}: {
		log?: string[];
		/** Whether another button comes before it. */
		hasFirst?: boolean;
		hasStepper?: boolean;
		disabled?: boolean;
		focusableWhenDisabled?: boolean;
	} = $props();
</script>

<Button id="before"><text>Before</text></Button>
<Toolbar.Root gap={1}>
	{#if hasFirst}
		<Toolbar.Button id="one"><text>One</text></Toolbar.Button>
	{/if}
	<Popover.Root onOpenChange={(open) => void log.push(`more:${open}`)}>
		<Popover.Trigger id="more" {disabled}>
			{#snippet render({ props })}
				<Toolbar.Button {...props as ToolbarButtonProps} {focusableWhenDisabled}>
					{#snippet children({ state })}
						<text>{state.disabled ? "(More)" : "More"}</text>
					{/snippet}
				</Toolbar.Button>
			{/snippet}
		</Popover.Trigger>
	</Popover.Root>
	<Toolbar.Button id="two"><text>Two</text></Toolbar.Button>
	<ToggleGroup>
		<Popover.Root>
			<Popover.Trigger id="pin" disabled>
				{#snippet render({ props })}
					<Toggle {...props as ToggleProps} value="pin">
						{#snippet children({ state })}
							<text>{state.disabled ? "(Pin)" : "Pin"}</text>
						{/snippet}
					</Toggle>
				{/snippet}
			</Popover.Trigger>
		</Popover.Root>
	</ToggleGroup>
	{#if hasStepper}
		<NumberField.Root onValueChange={(value) => void log.push(`size:${value}`)}>
			<NumberField.Increment id="up">
				{#snippet render({ props })}
					<Toolbar.Button {...props}><text>+</text></Toolbar.Button>
				{/snippet}
			</NumberField.Increment>
		</NumberField.Root>
	{/if}
</Toolbar.Root>
<Button id="after"><text>After</text></Button>
