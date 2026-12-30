<script lang="ts" module>
	export interface Person {
		readonly name: string;
	}
	export interface BoundMenuApi {
		setWrap?: (checked: boolean) => void;
		setOwner?: (owner: Person | null) => void;
	}
	export const PEOPLE: readonly Person[] = [{ name: "Ada" }, { name: "Grace" }];
</script>

<script lang="ts">
	import { keepPage, Menu } from "../../../../src/index.js";

	let {
		api = {},
		isLocked = false,
	}: {
		api?: BoundMenuApi;
		/** Whether the app lets nothing change. */
		isLocked?: boolean;
	} = $props();

	let wrap = $state(false);
	let owner: Person | null = $state.raw(PEOPLE[0]!);
	let isInviting = $state(false);
	let guest = $state("");
	$effect(() => {
		api.setWrap = (checked) => (wrap = checked);
		api.setOwner = (next) => (owner = next);
	});
</script>

<scroll-view data-testid="page" class="page" onlayoutchange={keepPage}>
	<text data-testid="state">{wrap ? "wrapped" : "cut off"}, {owner?.name ?? "nobody"}</text>
	<text data-testid="invite">{isInviting ? `invites "${guest}"` : "invites nobody"}</text>
	<Menu.Root>
		<Menu.Trigger class="trigger" data-testid="trigger"><text>View</text></Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup class="popup" data-testid="popup">
					<Menu.CheckboxItem
						class="item"
						data-testid="Wrap"
						bind:checked={
							() => wrap,
							(next) => {
								if (!isLocked) {
									wrap = next;
								}
							}
						}
					>
						<text>Wrap</text>
						<Menu.CheckboxItemIndicator><text>✓</text></Menu.CheckboxItemIndicator>
					</Menu.CheckboxItem>
					<Menu.RadioGroup
						bind:value={
							() => owner,
							(next) => {
								if (!isLocked) {
									owner = next;
								}
							}
						}
					>
						{#each PEOPLE as person (person.name)}
							<Menu.RadioItem class="item" value={person} data-testid={person.name}>
								<text>{person.name}</text>
							</Menu.RadioItem>
						{/each}
					</Menu.RadioGroup>
					<Menu.FilterProvider bind:value={guest}>
						<Menu.SubmenuRoot bind:open={isInviting}>
							<Menu.SubmenuTrigger class="item" label="Invite" data-testid="Invite"
								><text>Invite</text></Menu.SubmenuTrigger
							>
							<Menu.Portal>
								<Menu.Positioner>
									<Menu.Popup data-testid="Invite popup">
										<Menu.Input data-testid="Invite input" />
									</Menu.Popup>
								</Menu.Positioner>
							</Menu.Portal>
						</Menu.SubmenuRoot>
					</Menu.FilterProvider>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</scroll-view>

<style>
	:global {
		.page {
			width: 100vw;
			height: 100vh;
		}
		.trigger,
		.item {
			height: 44px;
		}
		.popup {
			background-color: white;
		}
	}
</style>
