<!--
  The index of every scenario: one link per route, as the specs in `tests/` open them.
-->
<script lang="ts">
	const scenarios = [
		{
			href: "/forms/remote",
			title: "SvelteKit remote functions",
			about: "A form() with server validation, with and without JavaScript.",
		},
		{
			href: "/forms/remote?validate=server",
			title: "SvelteKit remote functions, server validation only",
			about: "The same form without the browser's constraints, so the server finds every error.",
		},
		{
			href: "/forms/tanstack",
			title: "TanStack Form",
			about: "The form's values, errors, dirty and touched state from TanStack Form.",
		},
		{
			href: "/forms/formisch",
			title: "Formisch",
			about: "The form's values, errors, dirty and touched state from Formisch and Valibot.",
		},
		{
			href: "/apps/signup",
			title: "Signup page",
			about: "An account signup page with every control, on Sohedra's Form.",
		},
		{
			href: "/apps/settings",
			title: "Settings page",
			about: "A settings page of switches, checkbox groups, selects and radios in fieldsets.",
		},
	];
</script>

<svelte:head>
	<title>Sohedra web playground</title>
</svelte:head>

<h1>Scenarios</h1>
<ul>
	{#each scenarios as scenario (scenario.href)}
		<li>
			<a href={scenario.href}>{scenario.title}</a>
			<p>{scenario.about}</p>
		</li>
	{/each}
</ul>
