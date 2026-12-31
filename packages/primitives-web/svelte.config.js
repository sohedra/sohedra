export default {
	compilerOptions: {
		// Some of the tests' fixtures have `await` in markup.
		experimental: { async: true },
		// Test components read a prop once on purpose. `svelte-check` passes relative file names.
		warningFilter: ({ code, filename }) =>
			code !== "state_referenced_locally" || !filename?.includes("tests/"),
	},
};
