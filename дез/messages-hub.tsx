"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { Loader2 } from "lucide-react"
import { createClient } from "@/lib/supabase"
import {
  fetchConversations,
  fetchMessages,
  getConversationPeer,
  getOrCreateConversation,
  searchProfiles,
  sendMessage,
} from "@/lib/messages"
import type { ChatMessageData, CommentAuthor, ConversationPreview } from "@/lib/types"
import { MessagesInbox } from "./messages-inbox"
import { MessagesView } from "./messages-view"

interface MessagesHubProps {
  userId: string
  initialConversationId?: string | null
  className?: string
}

export function MessagesHub({
  userId,
  initialConversationId = null,
  className = "",
}: MessagesHubProps) {
  const supabase = useMemo(() => createClient(), [])
  const [conversations, setConversations] = useState<ConversationPreview[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(initialConversationId)
  const [messages, setMessages] = useState<ChatMessageData[]>([])
  const [peer, setPeer] = useState<CommentAuthor | null>(null)
  const [loadingInbox, setLoadingInbox] = useState(true)
  const [loadingChat, setLoadingChat] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadInbox = useCallback(async () => {
    setLoadingInbox(true)
    try {
      const list = await fetchConversations(supabase, userId)
      setConversations(list)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка загрузки")
    } finally {
      setLoadingInbox(false)
    }
  }, [supabase, userId])

  const loadChat = useCallback(
    async (conversationId: string) => {
      setLoadingChat(true)
      setError(null)
      try {
        const [msgs, other] = await Promise.all([
          fetchMessages(supabase, conversationId, userId),
          getConversationPeer(supabase, conversationId, userId),
        ])
        setMessages(msgs)
        setPeer(other)
      } catch (err) {
        setError(err instanceof Error ? err.message : "Ошибка чата")
      } finally {
        setLoadingChat(false)
      }
    },
    [supabase, userId]
  )

  useEffect(() => {
    loadInbox()
  }, [loadInbox])

  useEffect(() => {
    if (selectedId) loadChat(selectedId)
    else {
      setMessages([])
      setPeer(null)
    }
  }, [selectedId, loadChat])

  useEffect(() => {
    if (!selectedId) return

    const channel = supabase
      .channel(`messages:${selectedId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${selectedId}`,
        },
        (payload) => {
          const row = payload.new as {
            id: string
            sender_id: string
            content: string
            created_at: string
          }
          setMessages((prev) => {
            if (prev.some((m) => m.id === row.id)) return prev
            const d = new Date(row.created_at)
            return [
              ...prev,
              {
                id: row.id,
                senderId: row.sender_id,
                content: row.content,
                createdAt: row.created_at,
                timestamp: d.toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                }),
                isOwn: row.sender_id === userId,
              },
            ]
          })
          loadInbox()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [selectedId, supabase, userId, loadInbox])

  const handleSend = async (text: string) => {
    if (!selectedId || sending) return
    setSending(true)
    try {
      const row = await sendMessage(supabase, {
        conversationId: selectedId,
        senderId: userId,
        content: text,
      })
      const d = new Date(row.created_at)
      setMessages((prev) => [
        ...prev,
        {
          id: row.id,
          senderId: row.sender_id,
          content: row.content,
          createdAt: row.created_at,
          timestamp: d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          isOwn: true,
        },
      ])
      await loadInbox()
    } finally {
      setSending(false)
    }
  }

  const handleStartChat = async (user: CommentAuthor) => {
    const convId = await getOrCreateConversation(supabase, userId, user.id)
    await loadInbox()
    setSelectedId(convId)
    setPeer(user)
  }

  const handleSearch = (query: string) => searchProfiles(supabase, query, userId)

  return (
    <div className={`flex h-full ${className}`}>
      <div className={`w-full md:w-72 shrink-0 ${selectedId ? "hidden md:flex md:flex-col" : "flex flex-col"}`}>
        <MessagesInbox
          conversations={conversations}
          loading={loadingInbox}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onStartChat={handleStartChat}
          onSearchUsers={handleSearch}
        />
      </div>

      <div className={`flex-1 min-w-0 ${!selectedId ? "hidden md:flex md:flex-col" : "flex flex-col"}`}>
        {error && (
          <p className="text-center text-sm text-destructive py-2 px-4 bg-destructive/10">{error}</p>
        )}
        {!selectedId ? (
          <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm px-4 text-center">
            Выбери диалог или найди пользователя, чтобы начать переписку
          </div>
        ) : loadingChat && !peer ? (
          <div className="flex-1 flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
          </div>
        ) : peer ? (
          <MessagesView
            peer={peer}
            messages={messages}
            sending={sending}
            onSend={handleSend}
            onBack={() => setSelectedId(null)}
          />
        ) : null}
      </div>
    </div>
  )
}
