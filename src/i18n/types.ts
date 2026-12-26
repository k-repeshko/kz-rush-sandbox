import type { en } from './en.ts'

export const LANGUAGES = ['en', 'ru'] as const

export type Language = (typeof LANGUAGES)[number]

type WidenMessages<Value> = Value extends string
  ? string
  : { [Key in keyof Value]: WidenMessages<Value[Key]> }

export type Messages = WidenMessages<typeof en>

export type MessageParams = Record<string, string | number>

type MessageKeyOf<Value> = {
  [Key in keyof Value & string]: Value[Key] extends string
    ? Key
    : Value[Key] extends object
      ? `${Key}.${MessageKeyOf<Value[Key]>}`
      : never
}[keyof Value & string]

export type MessageKey = MessageKeyOf<Messages>

export interface I18nContextValue {
  language: Language
  messages: Messages
  setLanguage: (language: Language) => void
  t: (key: MessageKey, params?: MessageParams) => string
}

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && (LANGUAGES as readonly string[]).includes(value)
}
