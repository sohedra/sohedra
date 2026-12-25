// The playground: one app on the terminal, `primitives` or `tour`. Ctrl+C ends it.
import { render } from "@sohedra/svelte-opentui";

import Primitives from "./app.svelte";
import Tour from "./tour.svelte";

await render(process.argv[2] === "tour" ? Tour : Primitives);
