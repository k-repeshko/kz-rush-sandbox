import { DataPageView } from './DataPageView.tsx'
import type { DataPageProps } from './types.ts'

export function DataPage<Row>(props: DataPageProps<Row>) {
  return <DataPageView {...props} />
}
