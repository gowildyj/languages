/**
 * "Expand / collapse all" for study cards. Each card keeps its own open state, but a card's
 * own toggle only lasts until the next expand/collapse-all (tracked by `generation`).
 */
type Expand = { all: boolean; generation: number }
let state: Expand = { all: false, generation: 0 }
const listeners = new Set<() => void>()
export const expandStore = {
  get: () => state,
  subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } },
  toggle() {
    state = { all: !state.all, generation: state.generation + 1 }
    for (const listener of listeners) listener()
  },
}
