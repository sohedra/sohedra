<!--
  A Tooltip.Provider (`providerProps`) around one tooltip per `names` entry, which the demo can't
  repeat: trigger `trigger-<name>`, popup `popup-<name>` reading "Content <name>"; `triggerDelay`,
  `popupClass`, and a "Remove <removable>" button that unmounts that tooltip.
-->
<script lang="ts">
	import { Tooltip } from "#lib/components/tooltip/index.js";
	import type { TooltipProviderProps } from "#lib/components/tooltip/tooltip-types.js";

	let {
		providerProps = {},
		names = [""],
		triggerDelay,
		popupClass,
		removable,
	}: {
		providerProps?: Partial<TooltipProviderProps>;
		names?: string[];
		triggerDelay?: number;
		popupClass?: string;
		removable?: string;
	} = $props();

	let removed = $state(false);
</script>

<Tooltip.Provider {...providerProps}>
	{#each names as name (name)}
		{#if !(removed && name === removable)}
			<Tooltip.Root>
				<Tooltip.Trigger data-testid={`trigger-${name}`} delay={triggerDelay}
					>{name}</Tooltip.Trigger
				>
				<Tooltip.Portal>
					<Tooltip.Positioner>
						<Tooltip.Popup class={popupClass} data-testid={`popup-${name}`}>
							{name ? `Content ${name}` : "Content"}
						</Tooltip.Popup>
					</Tooltip.Positioner>
				</Tooltip.Portal>
			</Tooltip.Root>
		{/if}
	{/each}
	{#if removable !== undefined}
		<button type="button" onclick={() => (removed = true)}>Remove {removable}</button>
	{/if}
</Tooltip.Provider>
