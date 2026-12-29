import { useEffect, useRef, useState } from 'react'
import { useBlocker } from 'react-router-dom'
import type { UnsavedChangesGuard } from './types.ts'

export function useUnsavedChangesGuard(): UnsavedChangesGuard {
  const [isDirty, setIsDirty] = useState(false)
  // Refs let the router blocker see the latest state from the navigation that
  // follows a successful save, before React can commit the next render.
  const dirtyRef = useRef(false)
  const allowNavigationRef = useRef(false)

  const blocker = useBlocker(() => dirtyRef.current && !allowNavigationRef.current)

  useEffect(() => {
    if (!isDirty) return

    function handleBeforeUnload(event: BeforeUnloadEvent) {
      if (allowNavigationRef.current) return
      event.preventDefault()
      event.returnValue = ''
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [isDirty])

  function handleDirtyChange(dirty: boolean) {
    if (dirty) {
      allowNavigationRef.current = false
    }
    dirtyRef.current = dirty
    setIsDirty(dirty)
  }

  function handleGuardConfirm() {
    allowNavigationRef.current = true
    if (blocker.state === 'blocked') blocker.proceed()
  }

  function handleGuardOpenChange(open: boolean) {
    if (open || allowNavigationRef.current) return
    if (blocker.state === 'blocked') blocker.reset()
  }

  function allowNavigation() {
    allowNavigationRef.current = true
    dirtyRef.current = false
    setIsDirty(false)
  }

  return {
    guardOpen: blocker.state === 'blocked',
    handleDirtyChange,
    handleGuardConfirm,
    handleGuardOpenChange,
    allowNavigation,
  }
}
