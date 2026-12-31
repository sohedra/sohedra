<!--
  A Tooltip.Provider (`providerProps`) around one tooltip per `names` entry, which the demo can't
  repeat (`trigger-<name>`, `popup-<name>`): `triggerDelay`, `closeDelays` and `onOpenChange` by
  name, `popupClass`, and a "Remove <removable>" button that unmounts that tooltip.
-->
<script lang="ts">
	import { Tooltip } from "#lib/components/tooltip/index.js";
	import type {
		TooltipProviderProps,
		TooltipRootChangeEventDetails,
	} from "#lib/components/tooltip/tooltip-types.js";

	let {
		providerProps = {},
		names = [""],
		triggerDelay,
		closeDelays = {},
		onOpenChange,
		popupClass,
		removable,
	}: {
		providerProps?: Partial<TooltipProviderProps>;
		names?: string[];
		triggerDelay?: number;
		closeDelays?: Record<string, number>;
		onOpenChange?: (name: string, open: boolean, details: TooltipRootChangeEventDetails) => void;
		popupClass?: string;
		removable?: string;
	} = $props();

	let removed = $state(false);
</script>

<Tooltip.Provider {...providerProps}>
	{#each names as name (name)}
		{#if !(removed && name === removable)}
			<Tooltip.Root onOpenChange={(open, details) => onOpenChange?.(name, open, details)}>
				<Tooltip.Trigger
					data-testid={`trigger-${name}`}
					delay={triggerDelay}
					closeDelay={closeDelays[name]}
				>
					{name}
				</Tooltip.Trigger>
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
