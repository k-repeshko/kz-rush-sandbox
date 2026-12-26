import { en } from './en.ts'
import { ru } from './ru.ts'
import type { Language, MessageKey, MessageParams, Messages } from './types.ts'

const DICTIONARIES: Record<Language, Messages> = { en, ru }

export function getMessages(language: Language): Messages {
  return DICTIONARIES[language]
}

export function translate(
  messages: Messages,
  key: MessageKey,
  params?: MessageParams,
): string {
  const message = key.split('.').reduce<unknown>((value, part) => {
    if (typeof value === 'object' && value !== null) {
      return (value as Record<string, unknown>)[part]
    }
    return undefined
  }, messages)

  if (typeof message !== 'string') {
    return key
  }

  if (params === undefined) {
    return message
  }

  return message.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name]
    return value === undefined ? match : String(value)
  })
}
