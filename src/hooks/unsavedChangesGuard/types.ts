export type UnsavedChangesGuard = {
  /** True while a blocked navigation is awaiting the user's decision. */
  guardOpen: boolean
  /**
   * Pass to `SurveyForm`'s `onDirtyChange`. Keeps a ref in sync before state
   * so the router blocker sees the new value for the navigation that follows.
   */
  handleDirtyChange: (isDirty: boolean) => void
  /** Confirm the discard: mark the navigation allowed and proceed. */
  handleGuardConfirm: () => void
  /** `ConfirmDialog` `onOpenChange`: only a close request resets the blocker. */
  handleGuardOpenChange: (open: boolean) => void
  /** Allow the navigation that follows a successful save. */
  allowNavigation: () => void
}
