# Glossary

One word, one meaning, for the primitives. This page is the one source for names:
[architecture.md](architecture.md) and [code.md](code.md) link here instead of repeating them.
`pnpm lint` checks the class suffixes (`scripts/primitives-names.ts`).

## Words

| Word                                      | Means                                                                                                                                      | Was                |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------ |
| core, platform, component, page, registry | The layers of code ([architecture.md](architecture.md#layers-of-code))                                                                     | —                  |
| unit                                      | A folder under `foundation/`, in one of three tiers                                                                                        | job                |
| tier                                      | Capabilities, structures or patterns                                                                                                       | —                  |
| layer                                     | A unit's number in the import order: a unit imports only lower layers                                                                      | —                  |
| half                                      | A unit's code in core, or on one platform                                                                                                  | —                  |
| role                                      | What a file is: face, types, rules, block, session, null, wiring, reader, driver, frame, key map, markers, attributes, context, part       | —                  |
| flow                                      | One of the ten ways something moves, F1–F10                                                                                                | —                  |
| rule                                      | How one flow or unit does its job, with its twin and its check ([concepts.md](concepts.md))                                                | concept            |
| twin                                      | The file that already does a job the right way; new code starts from it                                                                    | —                  |
| block                                     | Anything a store owns, and the store itself                                                                                                | building block     |
| face                                      | A unit's `index.ts`: what other folders may import                                                                                         | —                  |
| port                                      | An interface a needer declares, of what it reads and calls of a provider                                                                   | `…View`            |
| service                                   | One member of `Platform`                                                                                                                   | —                  |
| fact                                      | A plain value a platform reports                                                                                                           | —                  |
| reader, driver                            | A platform half's files that read facts in, and carry effects out                                                                          | —                  |
| move                                      | What an input means (next, confirm, increment…), from the `move` unit                                                                      | —                  |
| key map                                   | A platform's table from input to move                                                                                                      | —                  |
| intent, command, query                    | The three kinds of member ([architecture.md](architecture.md#blocks-and-members))                                                          | step (for command) |
| `connect()`                               | A block's lifetime: starts its effects, watches and joins, once                                                                            | —                  |
| `join()`                                  | Membership: a child joins its parent and gets the release back                                                                             | —                  |
| bridge                                    | The page's agent entry: `snapshot`, `query`, `act`, `subscribe`                                                                            | —                  |
| agent description                         | The port a Store offers the bridge: its actions, items, what opening it reveals, what is secret                                            | —                  |
| source                                    | On change details, what caused the change (`"agent"`, `"pointer"`, `"keyboard"`…), beside its reason. Internal until the agent layer ships | —                  |

## Name endings

A name's first or last word says what it is. The list is closed.

| Ending                      | Is                                                                                       | Was                                           |
| --------------------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------- |
| `…Store`                    | Built by a part, which renders its state from it. Never a Svelte store                   | (nine classes misused it)                     |
| `…Behavior`                 | Built by a block, and uses a platform service or a fact function                         | `…Interaction`, plain nouns, misused `…Store` |
| `…Session`                  | One gesture or press, start to end, as plain data                                        | —                                             |
| (a plain noun)              | Any other block, named for what it holds: `Controllable`, `Presence`, `Emitter`          | —                                             |
| `…Handle`                   | The object a user creates to drive a component from outside                              | —                                             |
| `…Port`                     | A port, named `<Needer><Provider>Port`: `TabsTabRootPort` is the root as a tab sees it   | `…View`                                       |
| `…Facts`                    | The plain values a platform reports                                                      | `…Source`, where it meant facts               |
| `…Details`, `…Reason`       | A change's details; why it happened                                                      | `…Source`, where it meant a reason            |
| `…Event`                    | What an `Emitter` carries. A platform's event is never `…Event` in core                  | —                                             |
| `…State`                    | A part's public state, as Base UI's `state` prop. Never a class                          | —                                             |
| `…Props`, `…Deps`           | A block's two constructor arguments: what changes, and what is fixed                     | —                                             |
| `…StoreProps`, `…StoreDeps` | The same, for a store                                                                    | —                                             |
| `…Options`                  | A call's options: what a `use…` function's options function returns, or an argument      | —                                             |
| `…Context`                  | A defined context, holding a port                                                        | —                                             |
| `…KeyMap`                   | A platform's key map                                                                     | —                                             |
| `<x>-rules.ts`              | Pure decisions                                                                           | —                                             |
| `use…`                      | Called once while a part initializes; may read contexts and start effects; returns props | —                                             |
| `attach…`                   | Returns an attachment                                                                    | —                                             |
| `create…`                   | Returns a new object and starts nothing                                                  | —                                             |
| `define…`                   | Makes a definition at module scope, with no effect                                       | —                                             |
| `is…`, `has…`, `can…`       | Answers yes or no, with no effect                                                        | —                                             |

**Not used:** `…Intent`, `…ContextValue`, `…Config`, `…Manager`, `…Host`, `…Scope`, `…Helper`,
`…Util`, `…Keys`. The unit `focus-scope` is a folder name; no class in it ends in `…Scope`.

**Retired** (a converted unit no longer uses them): `…View` (now a port), `…Source` (now `…Facts` or
`…Reason`), `…Interaction` (now `…Behavior`), _job_ (now _unit_), _step_ as a kind of member (now
_command_), _primitive_ as a kind of block (now _plain block_).

## One name per idea

`anchorElement`, `popup` (not floating), `claim`, change details `{ event, trigger }`, "trigger
change". A _part_ is one public piece (not a slot), an _intent_ proposes a change (not an action or
a setter), a _rule_ decides (not a helper or a policy), a _handle_ drives a component from outside
(not a controller), the _platform_ is what core gets from where it runs (not a host or an adapter).
Names are full words; booleans read as questions (`isOpen`).

## Words that clash elsewhere

| Word                 | Clashes with                                                           | Decision                                                            |
| -------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------- |
| step                 | Base UI's `step` prop (NumberField, Slider)                            | Retired as a member kind: _command_                                 |
| `…Keys`              | React Aria's `Key`, an item's identity                                 | Retired: _key map_                                                  |
| primitive            | The package names                                                      | Retired as a block kind: _plain block_                              |
| `…View`              | Lynx's `<view>`, `UIView`, Android's `View`                            | Retired: _port_                                                     |
| `…Store`             | `svelte/store`                                                         | Kept: Base UI and Ariakit use it in our sense, and core is internal |
| `…State`             | Compose, Flutter and SwiftUI state holders; Bits UI's `…State` classes | Kept: ours is a part's public state, as Base UI's                   |
| `…Behavior`          | Base UI prop values (`thumbCollisionBehavior`)                         | Kept: a class ending, not a prop value                              |
| `…Event`             | React Aria's `PressEvent`, Base UI's `eventDetails.event`              | Kept, narrowed to an `Emitter`'s payload                            |
| intent               | Flutter's and Android's `Intent`                                       | Kept: our readers are Svelte developers                             |
| port                 | Dart's `SendPort`, the web's `MessagePort`                             | Kept                                                                |
| `connect()`, service | Zag's `connect()` and `Service`                                        | Kept                                                                |
