"use client"

import { useEffect, useMemo, useState } from "react"
import { motion } from "framer-motion"
import { Search, X } from "lucide-react"
import { fetchProfileByUsername } from "@/lib/profilesByUsername"
import { createClient } from "@/lib/supabase/client"
import type { SupabaseClient, User } from "@supabase/supabase-js"
import { FollowButton } from "./follow-button"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"

type ProfileLike = {
  id: string
  username: string
  display_name?: string
  avatar_url?: string
}

export function AccountSearchSheet({
  open,
  onOpenChange,
  onFollowToggled,
}: {
  open: boolean
  onOpenChange: (next: boolean) => void
  onFollowToggled?: () => void | Promise<void>
}) {
  const supabase = useMemo(() => createClient(), []) as SupabaseClient

  const [authUser, setAuthUser] = useState<User | null>(null)

  const [query, setQuery] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [found, setFound] = useState<ProfileLike | null>(null)

  useEffect(() => {
    let mounted = true
    ;(async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!mounted) return
      setAuthUser(user)
    })()
    return () => {
      mounted = false
    }
  }, [supabase])

  useEffect(() => {
    if (!open) {
      setQuery("")
      setFound(null)
      setError(null)
      setLoading(false)
    }
  }, [open])

  const cleanQuery = (value: string) =>
    value.trim().replace(/^@/, "").toLowerCase()

  const handleSearch = async () => {
    const clean = cleanQuery(query)
    if (!clean) {
      setFound(null)
      setError(null)
      return
    }

    setLoading(true)
    setError(null)
    setFound(null)

    try {
      const profile = await fetchProfileByUsername(supabase, clean)
      if (!profile) {
        setError("Профиль не найден")
        return
      }
      setFound({
        id: profile.id,
        username: profile.username,
        display_name: profile.display_name ?? undefined,
        avatar_url: profile.avatar_url ?? undefined,
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка поиска")
    } finally {
      setLoading(false)
    }
  }

  const handleFollowToggled = async () => {
    await onFollowToggled?.()
    onOpenChange(false)
  }

  if (!open) return null

  return (
    <>
      <motion.div
        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onOpenChange}
      />
      <motion.div
        className="fixed bottom-0 left-0 z-50 w-full h-full bg-background/95 backdrop-blur-xl rounded-t-3xl"
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
      >
        {/* Draggable handle */}
        <div className="flex justify-center pt-3 pb-2">
          <div className="w-12 h-1 rounded-full bg-border" />
        </div>

        <div className="flex items-center justify-between px-4 pb-3 border-b border-border">
          <motion.button
            type="button"
            onClick={() => onOpenChange(false)}
            className="p-1.5 rounded-full hover:bg-secondary"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
          >
            <X className="w-5 h-5" />
          </motion.button>

          <span className="font-semibold">Поиск аккаунтов</span>

          <div className="flex-1" />
        </div>

        <div className="px-4 py-4 overflow-y-auto h-full">
          <div className="mt-4 space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="@username"
                className="pl-9"
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSearch()
                }}
              />
            </div>

            <div className="flex gap-2">
              <Button
                type="button"
                onClick={handleSearch}
                disabled={loading}
                className="flex-1"
              >
                {loading ? "Ищу…" : "Найти"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setQuery("")
                  setFound(null)
                  setError(null)
                }}
                disabled={loading}
              >
                Очистить
              </Button>
            </div>

            {error && (
              <p className="text-sm text-destructive rounded-lg bg-destructive/10 p-3">
                {error}
              </p>
            )}

            {found && (
              <Card className="p-4 flex items-center gap-3">
                <div className="flex items-center gap-3 flex-1">
                  {/* Minimal avatar fallback: rely on URL existing */}
                  <div className="h-10 w-10 rounded-full overflow-hidden bg-muted flex items-center justify-center">
                    {found.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={found.avatar_url}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        {found.username.slice(0, 1).toUpperCase()}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="font-semibold truncate">
                      {found.display_name ? found.display_name : found.username}
                    </div>
                    <div className="text-xs text-muted-foreground truncate">
                      @{found.username}
                    </div>
                  </div>
                </div>

                <div className="w-44">
                  <FollowButton
                    targetUserId={found.id}
                    currentUserId={authUser?.id ?? null}
                    className="mb-0"
                    onToggled={handleFollowToggled}
                  />
                </div>
              </Card>
            )}

            {!found && !error && (
              <p className="text-xs text-muted-foreground">
                Введи <span className="font-medium">@username</span> чтобы найти аккаунт.
              </p>
            )}
          </div>
        </div>
      </motion.div>
    </>
  )
}
