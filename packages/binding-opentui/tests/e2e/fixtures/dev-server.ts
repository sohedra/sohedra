import { createServer, createServerModuleRunner } from "vite";

import { opentui } from "../../../src/build/vite-plugin.ts";

const [, , folder] = process.argv;
const server = await createServer({
	root: folder,
	configFile: false,
	logLevel: "error",
	plugins: [opentui()],
	server: { middlewareMode: true, ws: false },
});
await createServerModuleRunner(server.environments.ssr).import("/main.ts");
