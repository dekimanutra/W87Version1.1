"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Image from "next/image"
import { motion, AnimatePresence } from "framer-motion"
import { Loader2 } from "lucide-react"
import { useRouter, useSearchParams } from "next/navigation"
import { BottomNav } from "@/components/w87/bottom-nav"
import { FeedPost } from "@/components/w87/feed-post"
import { AccountSearchSheet } from "@/components/w87/account-search-sheet"

import { CreatePost } from "@/components/w87/create-post"
import { W87Logo } from "@/components/w87/w87-logo"
import { createClient } from "@/lib/supabase"
import {
  createComment,
  deleteComment,
  fetchCommentsForPost,
} from "@/lib/comments"
import {
  createPost,
  deletePost,
  fetchPosts,
  fetchUserPosts,
  likePost,
  unlikePost,
  syncLikesFromDb,
  toggleRepost,
  uploadPostImage,
  uploadPostAudio,
} from "@/lib/posts"
import { addXpToProfile, fetchProfile, profileFromAuthUser } from "@/lib/profiles"
import type { FeedPostData, ProfileView } from "@/lib/types"
import type { User } from "@supabase/supabase-js"
import { fetchSubscriptionsFeed } from "@/lib/subscriptions-feed"


type NavItem = "home" | "subscriptions" | "create" | "search" | "profile"



export function HomePage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = useMemo(() => createClient(), [])

  const [activeNav, setActiveNav] = useState<NavItem>("home")
  const [showCreatePost, setShowCreatePost] = useState(false)
  const [showSearch, setShowSearch] = useState(false)
  const [authUser, setAuthUser] = useState<User | null>(null)
  const [posts, setPosts] = useState<FeedPostData[]>([])
  const [userPosts, setUserPosts] = useState<FeedPostData[]>([])
  const [postCount, setPostCount] = useState(0)
  const [profileView, setProfileView] = useState<ProfileView | null>(null)
  const [loading, setLoading] = useState(true)
  const [feedError, setFeedError] = useState<string | null>(null)

  const loadFeed = useCallback(
    async (viewerId?: string) => {
      const data = await fetchPosts(supabase, viewerId)
      // Вторичная синхронизация лайков — гарантирует, что `likedByMe`
      // соответствует реальному состоянию таблицы `likes` даже если
      // основной запрос вернул устаревший кэш.
      const synced = await syncLikesFromDb(supabase, data, viewerId)
      setPosts(synced)
    },
    [supabase]
  )

  const loadSubscriptionsFeed = useCallback(
    async (viewerId: string) => {
      const data = await fetchSubscriptionsFeed(supabase, viewerId)
      setPosts(data)
    },
    [supabase]
  )

  const loadUserData = useCallback(
    async (user: User) => {
      await addXpToProfile(supabase, user.id, 0, true)
      const profile = await fetchProfile(supabase, user.id)
      const mapped = profileFromAuthUser(user, profile)
      setProfileView(mapped)
      const mine = await fetchUserPosts(supabase, user.id, user.id)
      setUserPosts(mine)
      setPostCount(mine.length)
      return mapped
    },
    [supabase]
  )

  const refresh = useCallback(async () => {
    setFeedError(null)
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      setAuthUser(user)
      if (!user) return
      await loadFeed(user.id)
      await loadUserData(user)
    } catch (err) {
      setFeedError(err instanceof Error ? err.message : "Ошибка загрузки")
    } finally {
      setLoading(false)
    }
  }, [supabase, loadFeed, loadUserData])

  useEffect(() => {
    const tab = searchParams.get("tab")
    if (tab === "subscriptions") setActiveNav("subscriptions")
  }, [searchParams])


  useEffect(() => {
    refresh()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthUser(session?.user ?? null)
      if (session?.user) {
        loadFeed(session.user.id)
        loadUserData(session.user)
      }
    })

    return () => subscription.unsubscribe()
  }, [supabase, refresh, loadFeed, loadUserData])

  const handleNavigate = (item: NavItem) => {
    if (item === "create") {
      setShowCreatePost(true)
      return
    }
    if (item === "search") {
      router.push("/search")
      return
    }
    if (item === "profile") {
      router.push("/profile")
      return
    }
    if (item === "subscriptions") {
      setActiveNav("subscriptions")
      if (authUser?.id) loadSubscriptionsFeed(authUser.id)
      return
    }
    setActiveNav(item)
  }


   const handleCreatePost = async (payload: {
     content: string
     imageFile?: File
     audioFile?: File
   }) => {
     if (!authUser) throw new Error("Нужно войти в аккаунт")

     let imageUrl: string | undefined
     if (payload.imageFile) {
       imageUrl = await uploadPostImage(supabase, authUser.id, payload.imageFile)
     }

     let audioUrl: string | undefined
     if (payload.audioFile) {
       audioUrl = await uploadPostAudio(supabase, authUser.id, payload.audioFile)
     }

     const text = payload.content.trim() || (imageUrl ? "" : "")
     if (!text && !imageUrl && !audioUrl) throw new Error("Добавь текст, фото или голосовое")

     await createPost(supabase, {
       userId: authUser.id,
       content: text || " ",
       imageUrl,
       audioUrl,
     })

     await loadFeed(authUser.id)
     await loadUserData(authUser)
   }

  const handleDeletePost = async (postId: string) => {
    if (!authUser) return
    await deletePost(supabase, postId, authUser.id)
    setPosts((prev) => prev.filter((p) => p.id !== postId))
    setUserPosts((prev) => prev.filter((p) => p.id !== postId))
    setPostCount((c) => Math.max(0, c - 1))
  }

  const handleRepostToggle = async (postId: string) => {
    if (!authUser) return
    await toggleRepost(supabase, authUser.id, postId)
    const synced = await syncLikesFromDb(supabase, posts, authUser.id)
    setPosts(synced)
  }

  // ── Синхронизация лайков с БД ───────────────────────────────────────────
  useEffect(() => {
    if (!authUser || posts.length === 0) return
    let cancelled = false
    ;(async () => {
      const synced = await syncLikesFromDb(supabase, posts, authUser.id)
      if (!cancelled) setPosts(synced)
    })()
    return () => { cancelled = true }
  }, [authUser?.id, posts.length, supabase])

  const handleLikeToggle = async (postId: string, liked: boolean) => {
    if (!authUser) return
    if (liked) {
      await likePost(supabase, authUser.id, postId)
      // locally increment – keep the optimistic heart filled
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, likedByMe: true, likes: p.likes + 1 }
            : p,
        ),
      )
    } else {
      await unlikePost(supabase, authUser.id, postId)
      // locally decrement – keep the heart empty
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, likedByMe: false, likes: Math.max(0, p.likes - 1) }
            : p,
        ),
      )
    }
    await loadUserData(authUser)
  }

  const commentActions = authUser
    ? {
        onLoad: (postId: string) => fetchCommentsForPost(supabase, postId),
        onReply: async (
          postId: string,
          parentId: string | null,
          content: string
        ) => {
          await createComment(supabase, {
            postId,
            userId: authUser.id,
            content,
            parentId,
          })
          await loadFeed(authUser.id)
        },
        onDeleteComment: async (commentId: string) => {
          await deleteComment(supabase, commentId, authUser.id)
          await loadFeed(authUser.id)
        },
      }
    : undefined

  const feedPostActions = {
    currentUserId: authUser?.id,
    onDelete: handleDeletePost,
    onLikeToggle: handleLikeToggle,
    onRepostToggle: handleRepostToggle,
    onOpenThread: (postId: string) => router.push(`/post/${postId}`),
    commentActions,
  }

  const currentUser = profileView ?? { name: "User" }

  return (
    <motion.div className="min-h-screen bg-muted">

      <div className="relative mx-auto w-full max-w-lg min-h-screen bg-background text-foreground border-x border-border shadow-2xl shadow-black/30">
        <header className="sticky top-0 z-40 bg-black border-b border-border">
          <div className="w-full flex items-center justify-center h-14 px-4 relative">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
            >
              <Image
                src="/logo.png"
                alt="W87"
                width={48}
                height={24}
                className="h-6 w-auto brightness-200 contrast-200 invert"
                priority
              />
            </motion.div>
          </div>
        </header>

        <main className="pb-20">
          {loading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
            </div>
          ) : feedError ? (
            <p className="text-center text-sm text-destructive py-8 px-4">
              {feedError}
            </p>
          ) : (
            <AnimatePresence mode="wait">
              {(activeNav === "home" || activeNav === "subscriptions") && (
                <motion.div
                  key={activeNav}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.2 }}
                >
                  {activeNav === "subscriptions" && (
                    <div className="px-4 py-3 border-b border-border">
                      <h2 className="font-semibold">Только подписки</h2>
                      <p className="text-xs text-muted-foreground">
                        Лента из авторов, на которых ты подписан
                      </p>
                    </div>
                  )}
                  {posts.length === 0 ? (
                    <p className="text-center text-sm text-muted-foreground py-12 px-4">
                      Пока нет постов. Нажми + и создай первый!
                    </p>
                  ) : (
                    posts.map((post) => (
                      <FeedPost key={post.id} {...post} {...feedPostActions} />
                    ))
                  )}
                </motion.div>
              )}


            </AnimatePresence>
          )}
        </main>

        <BottomNav active={activeNav} onNavigate={handleNavigate} />

        <AccountSearchSheet
          open={showSearch}
          onOpenChange={setShowSearch}
          onFollowToggled={async () => {
            // После подписки можно обновить ленту подписок, если сейчас она активна
            if (activeNav === "subscriptions" && authUser?.id) {
              await loadSubscriptionsFeed(authUser.id)
            }
          }}
        />

        <CreatePost
          isOpen={showCreatePost}
          onClose={() => setShowCreatePost(false)}
          onSubmit={handleCreatePost}
          user={currentUser}
        />
      </div>
    </motion.div>
  )
}
