"use client"

import { useCallback, useEffect, useState } from "react"
import { motion } from "framer-motion"
import { Loader2, MessageSquarePlus, Search } from "lucide-react"
import type { ConversationPreview, CommentAuthor } from "@/lib/types"
import { UserAvatar } from "./user-avatar"

interface MessagesInboxProps {
  conversations: ConversationPreview[]
  loading: boolean
  selectedId: string | null
  onSelect: (conversationId: string) => void
  onStartChat: (user: CommentAuthor) => Promise<void>
  onSearchUsers: (query: string) => Promise<CommentAuthor[]>
}

export function MessagesInbox({
  conversations,
  loading,
  selectedId,
  onSelect,
  onStartChat,
  onSearchUsers,
}: MessagesInboxProps) {
  const [search, setSearch] = useState("")
  const [searching, setSearching] = useState(false)
  const [results, setResults] = useState<CommentAuthor[]>([])
  const [starting, setStarting] = useState<string | null>(null)

  // Удалено: DM функционал больше не поддерживается

  useEffect(() => {
    const t = setTimeout(() => runSearch(search), 300)
    return () => clearTimeout(t)
  }, [search, runSearch])

  const handleStart = async (user: CommentAuthor) => {
    setStarting(user.id)
    try {
      await onStartChat(user)
      setSearch("")
      setResults([])
    } finally {
      setStarting(null)
    }
  }

  return (
    <div className="flex flex-col h-full border-r border-border bg-background">
      <div className="px-4 py-3 border-b border-border">
        <h2 className="font-semibold text-lg mb-3">Сообщения</h2>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Найти пользователя..."
            className="w-full pl-9 pr-4 py-2.5 rounded-full bg-secondary/50 border border-border text-sm focus:outline-none focus:ring-1 focus:ring-foreground/20"
          />
        </div>
        {search.trim().length >= 2 && (
          <div className="mt-2 rounded-xl border border-border overflow-hidden bg-card">
            {searching ? (
              <div className="flex justify-center py-4">
                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
              </div>
            ) : results.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-4">Никого не найдено</p>
            ) : (
              results.map((user) => (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => handleStart(user)}
                  disabled={starting === user.id}
                  className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-secondary/50 text-left disabled:opacity-50"
                >
                  <UserAvatar src={user.avatar} alt={user.name} size="sm" hasStroke={false} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">{user.name}</p>
                    <p className="text-xs text-muted-foreground truncate">@{user.username}</p>
                  </div>
                  <MessageSquarePlus className="w-4 h-4 text-muted-foreground shrink-0" />
                </button>
              ))
            )}
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <motion.div className="flex justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </motion.div>
        ) : conversations.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground py-12 px-4">
            Нет диалогов. Найди пользователя и напиши первым.
          </p>
        ) : (
          conversations.map((conv) => (
            <button
              key={conv.id}
              type="button"
              onClick={() => onSelect(conv.id)}
              className={`w-full flex items-center gap-3 px-4 py-3.5 hover:bg-secondary/40 text-left transition-colors border-b border-border/50 ${
                selectedId === conv.id ? "bg-secondary/60" : ""
              }`}
            >
              <UserAvatar
                src={conv.otherUser.avatar}
                alt={conv.otherUser.name}
                size="md"
                hasStroke={false}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm truncate">{conv.otherUser.name}</span>
                  {conv.lastMessageAt && (
                    <span className="text-[10px] text-muted-foreground shrink-0">
                      {conv.lastMessageAt}
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  {conv.lastMessage}
                </p>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  )
}
