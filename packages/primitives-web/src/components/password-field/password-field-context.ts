// PasswordField's contexts: defined here, on the web, and typed for the web. Core never reads a
// context.
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type {
	PasswordFieldRootView,
	PasswordFieldToggleIndicatorToggleView,
} from "@sohedra/primitives-core/password-field";

import type { WebTypes } from "../../foundation/kernel/index.js";

/** The password field a part sits in: PasswordField.Root sets its store. */
export const PasswordFieldRootContext =
	defineContext<PasswordFieldRootView<WebTypes>>("PasswordField.Root");

/** The toggle an indicator sits in: PasswordField.Toggle sets its store. */
export const PasswordFieldToggleContext =
	defineContext<PasswordFieldToggleIndicatorToggleView>("PasswordField.Toggle");
