import { createStore } from 'zustand/vanilla'
import { useStore } from 'zustand'

interface AccountDialogState {
  readonly open: boolean
  show: () => void
  close: () => void
}

export const accountDialogStore = createStore<AccountDialogState>()((set) => ({
  open: false,
  show: () => set({ open: true }),
  close: () => set({ open: false }),
}))

export function useAccountDialog<T>(selector: (state: AccountDialogState) => T): T {
  return useStore(accountDialogStore, selector)
}
