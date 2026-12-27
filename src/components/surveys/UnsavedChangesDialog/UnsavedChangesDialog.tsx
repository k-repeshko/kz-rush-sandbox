import { ConfirmDialog } from '@kz-rush/site-ui'
import type { UnsavedChangesDialogProps } from './types.ts'

export function UnsavedChangesDialog({
  open,
  onOpenChange,
  onConfirm,
  title,
  description,
  confirmLabel,
  cancelLabel,
}: UnsavedChangesDialogProps) {
  if (!open) return null

  return (
    <ConfirmDialog
      open
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      confirmLabel={confirmLabel}
      cancelLabel={cancelLabel}
      confirmVariant="destructive"
      onConfirm={onConfirm}
    >
      {(triggerProps) => (
        // ConfirmDialog always renders a trigger. The router blocker opens
        // this dialog, so its trigger stays hidden and out of the tab order.
        <button
          type="button"
          aria-hidden="true"
          tabIndex={-1}
          hidden
          {...triggerProps}
        />
      )}
    </ConfirmDialog>
  )
}
