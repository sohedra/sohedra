// Avatar's context: defined here, on the web. Core never reads a context.

import type { AvatarStore } from "@sohedra/primitives-core/avatar";
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";

/** The avatar a part sits in: Avatar.Root sets its store. */
export const AvatarRootContext = defineContext<AvatarStore>("Avatar.Root");
