"use client"

import { useEffect, useMemo, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import type { SupabaseClient } from "@supabase/supabase-js"
import { followUser, unfollowUser, isFollowing } from "@/lib/follows"

export function FollowButton({
  targetUserId,
  currentUserId,
  className = "",
  onToggled,
}: {
  targetUserId: string
  currentUserId?: string | null
  className?: string
  onToggled?: () => Promise<void> | void
}) {
  const supabase = useMemo(() => createClient(), []) as SupabaseClient
  const [following, setFollowing] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let mounted = true

    ;(async () => {
      if (!currentUserId) return
      try {
        const res = await isFollowing(supabase, currentUserId, targetUserId)
        if (mounted) setFollowing(res)
      } catch {
        // ignore
      }
    })()

    return () => {
      mounted = false
    }
  }, [currentUserId, targetUserId, supabase])

  const toggle = async () => {
    if (!currentUserId || loading) return
    setLoading(true)

    try {
      if (following) {
        await unfollowUser(supabase, currentUserId, targetUserId)
        setFollowing(false)
      } else {
        await followUser(supabase, currentUserId, targetUserId)
        setFollowing(true)
      }

      await onToggled?.()
    } catch {
      // ignore for now
    } finally {
      setLoading(false)
    }
  }

  if (!currentUserId || currentUserId === targetUserId) return null

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={loading}
      className={`mb-1 w-full rounded-full py-2.5 text-sm font-semibold ${
        following
          ? "bg-background/10 border border-white/10 text-muted-foreground"
          : "bg-foreground text-background"
      } ${className}`}
    >
      {loading ? "…" : following ? "Following" : "Follow"}
    </button>
  )
}

export default FollowButton
