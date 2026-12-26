import moment from 'moment'
import 'moment/dist/locale/ru.js'
import type { Language } from './types.ts'

export function applyDateLocale(language: Language): void {
  moment.locale(language)
}
