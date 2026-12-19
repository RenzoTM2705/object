import { createStore } from 'zustand/vanilla'
import { useStore } from 'zustand'
import type { Messages } from '@/i18n/messages'

export type NoticeKey = keyof Messages['notices']

export interface Notice {
  readonly key: NoticeKey
  /** Dato opcional para el texto (p. ej. el nombre de un diseño). */
  readonly detail?: string
  readonly seq: number
}

interface NoticeState {
  readonly notice: Notice | null
  show: (key: NoticeKey, detail?: string) => void
  clear: () => void
}

let seq = 0
export const noticeStore = createStore<NoticeState>()((set) => ({
  notice: null,
  show: (key, detail) => set({ notice: { key, detail, seq: ++seq } }),
  clear: () => set({ notice: null }),
}))

export function useNotice(): Notice | null {
  return useStore(noticeStore, (s) => s.notice)
}
