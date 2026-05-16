"use client"

import { useRef, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { X, Loader2, MessageCircle, Mic, Trash2, Pause, Play } from "lucide-react"
import { useRouter } from "next/navigation"
import type { CommentNode } from "@/lib/types"
import { UserAvatar } from "./user-avatar"
import { VerificationBadge } from "./verification-badge"
import { createClient } from "@/lib/supabase"
import { uploadPostAudio } from "@/lib/posts"

interface CommentThreadProps {
   comments: CommentNode[]
   currentUserId?: string
   loading?: boolean
   error?: string | null
   compact?: boolean
   onReply: (parentId: string | null, content: string, audioUrl?: string) => Promise<void>
   onDelete?: (commentId: string) => Promise<void>
}

export function CommentThread({
   comments,
   currentUserId,
   loading = false,
   error = null,
   compact = false,
   onReply,
   onDelete,
}: CommentThreadProps) {
   const [draft, setDraft] = useState("")
   const [sending, setSending] = useState(false)
   const [submitError, setSubmitError] = useState<string | null>(null)
   
    // Voice recording state
    const [isRecording, setIsRecording] = useState(false)
    const [audioBlob, setAudioBlob] = useState<Blob | null>(null)
    const [audioUrl, setAudioUrl] = useState<string | null>(null)
    const [secondsElapsed, setSecondsElapsed] = useState(0)
    const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null)
    const [stream, setStream] = useState<MediaStream | null>(null)
    const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null)

    // Voice recording functions
    const startRecording = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        setStream(stream)

        const mediaRecorder = new MediaRecorder(stream, {
          mimeType: "audio/webm",
        })
        setMediaRecorder(mediaRecorder)

        let recordedChunks: BlobPart[] = []

        mediaRecorder.ondataavailable = (e) => {
          if (e.data.size > 0) {
            recordedChunks.push(e.data)
          }
        }

        mediaRecorder.onstop = () => {
          const blob = new Blob(recordedChunks, { type: "audio/webm" })
          setAudioBlob(blob)
          setAudioUrl(URL.createObjectURL(blob))
        }

        mediaRecorder.start()
        setIsRecording(true)
        setSecondsElapsed(0)

        // Update timer every second, auto-stop at 30 seconds for comments
        recordingIntervalRef.current = setInterval(() => {
          setSecondsElapsed((prev) => {
            const newVal = prev + 1
            if (newVal >= 30) {
              // Auto-stop at 30 seconds for comments
              stopRecording()
            }
            return newVal
          })
        }, 1000)
      } catch (err) {
        console.error("Failed to start recording:", err)
        setSubmitError("Не удалось получить доступ к микрофону")
      }
    }

    const stopRecording = () => {
      if (mediaRecorder && mediaRecorder.state !== "inactive") {
        mediaRecorder.stop()
      }
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current)
        recordingIntervalRef.current = null
      }
      if (stream) {
        stream.getTracks().forEach(track => track.stop())
        setStream(null)
      }
      setIsRecording(false)
      setMediaRecorder(null)
    }

    const cancelRecording = () => {
      stopRecording()
      setAudioBlob(null)
      if (audioUrl) URL.revokeObjectURL(audioUrl)
      setAudioUrl(null)
      setSecondsElapsed(0)
    }

   const handleSubmit = async (e: React.FormEvent) => {
     e.preventDefault()
     const text = draft.trim()
     if ((!text && !audioBlob) || sending) return
     setSending(true)
     setSubmitError(null)
     try {
       let commentAudioUrl = null
       if (audioBlob) {
         // Upload audio to Supabase storage
         const supabase = createClient()
         const fileName = `comment-audio-${Date.now()}.webm`
         commentAudioUrl = await uploadPostAudio(supabase, "comment-user", new File([audioBlob], fileName, { type: "audio/webm" }))
         // Clean up local audio state after upload
         setAudioBlob(null)
         if (audioUrl) URL.revokeObjectURL(audioUrl)
         setAudioUrl(null)
         setSecondsElapsed(0)
       }
       await onReply(null, text, commentAudioUrl)
       setDraft("")
     } catch (err) {
       setSubmitError(err instanceof Error ? err.message : "Не удалось отправить")
     } finally {
       setSending(false)
     }
   }

  const displayError = error || submitError

  return (
    <motion.div
      className={
        compact
          ? "mx-3 mb-3 rounded-xl border border-border overflow-hidden"
          : "border-t border-border"
      }
    >
      <div className="border-b border-border px-4 py-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <MessageCircle className="h-4 w-4" />
          Комментарии
        </h2>
      </div>

      {displayError && (
        <p className="border-b border-destructive/20 bg-destructive/10 px-4 py-2 text-sm text-destructive">
          {displayError}
        </p>
      )}

      {loading ? (
        <motion.div className="flex justify-center py-10">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </motion.div>
      ) : comments.length === 0 ? null : (
        <div className="divide-y divide-border/60">
          {comments.map((node) => (
            <CommentBranch
              key={node.id}
              node={node}
              depth={0}
              currentUserId={currentUserId}
              onReply={onReply}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}

       <form
         onSubmit={handleSubmit}
         className={`border-t border-border bg-background/95 backdrop-blur-xl ${
           compact ? "p-3" : "sticky bottom-0 px-4 py-3"
         }`}
       >
         <div className="flex gap-2">
           <input
             type="text"
             value={draft}
             onChange={(e) => setDraft(e.target.value)}
             placeholder="Написать комментарий..."
             className="flex-1 rounded-full border border-border bg-secondary/50 px-4 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-foreground/20"
           />
           {/* Voice recording button */}
           <motion.button
             type="button"
             onClick={isRecording ? cancelRecording : startRecording}
             className={`p-2.5 rounded-full ${
               isRecording
                 ? "bg-destructive text-background"
                 : "hover:bg-secondary text-muted-foreground"
             }`}
             whileHover={{ scale: 1.1 }}
             whileTap={{ scale: 0.9 }}
             aria-label={isRecording ? "Cancel recording" : "Record voice comment"}
             disabled={sending}
           >
             {isRecording ? (
               <X className="w-5 h-5" />
             ) : (
               <Mic className="w-5 h-5" />
             )}
           </motion.button>
           
           {/* Recording controls */}
           {isRecording && (
             <div className="flex-1 flex items-center justify-center space-x-3">
               <div className="flex items-center space-x-2">
                 <div className="w-2 h-2 bg-destructive rounded-full animate-pulse" />
                 <span className="text-sm text-foreground">
                   Recording...
                 </span>
               </div>
               <div className="text-sm text-muted-foreground">
                 {(() => {
                   const minutes = Math.floor(secondsElapsed / 60);
                   const remainingSeconds = secondsElapsed % 60;
                   return `${minutes}:${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}`;
                 })()}
               </div>
               <motion.button
                 type="button"
                 onClick={stopRecording}
                 className="p-2 rounded-full hover:bg-secondary"
                 whileHover={{ scale: 1.1 }}
                 whileTap={{ scale: 0.9 }}
                 aria-label="Stop recording"
               >
                 <Mic className="w-5 h-5" />
               </motion.button>
             </div>
           )}
           
           <motion.button
             type="submit"
             disabled={!draft.trim() && !audioBlob || sending}
             className="rounded-full bg-foreground px-4 py-2.5 text-sm font-semibold text-background disabled:opacity-40"
             whileTap={{ scale: 0.97 }}
           >
             {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Отпр."}
           </motion.button>
         </div>
       </form>
    </motion.div>
  )
}

function CommentBranch({
  node,
  depth,
  currentUserId,
  onReply,
  onDelete,
}: {
  node: CommentNode
  depth: number
  currentUserId?: string
  onReply: (parentId: string | null, content: string) => Promise<void>
  onDelete?: (commentId: string) => Promise<void>
}) {
  const router = useRouter()
  const [replyOpen, setReplyOpen] = useState(false)
  const [replyDraft, setReplyDraft] = useState("")
  const [sending, setSending] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [replyError, setReplyError] = useState<string | null>(null)

  const canDelete = currentUserId === node.authorId && onDelete
  const maxDepth = 4
  const paddingLeft = Math.min(depth, maxDepth) * 16

  const submitReply = async (e: React.FormEvent) => {
    e.preventDefault()
    const text = replyDraft.trim()
    if (!text || sending) return
    setSending(true)
    setReplyError(null)
    try {
      await onReply(node.id, text)
      setReplyDraft("")
      setReplyOpen(false)
    } catch (err) {
      setReplyError(err instanceof Error ? err.message : "Ошибка ответа")
    } finally {
      setSending(false)
    }
  }

  const handleDelete = async () => {
    if (!onDelete || deleting) return
    if (!window.confirm("Удалить комментарий?")) return
    setDeleting(true)
    try {
      await onDelete(node.id)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <motion.div style={{ paddingLeft: depth > 0 ? paddingLeft : undefined }}>
      <div className="flex gap-3 px-4 py-3">
        <button
          type="button"
          onClick={() => {
            router.push(`/u/${encodeURIComponent(node.author.username)}`)
          }}
          className="p-0 m-0 bg-transparent border-none cursor-pointer"
          aria-label={`Открыть профиль ${node.author.username}`}
        >
          <UserAvatar
            src={node.author.avatar}
            alt={node.author.name}
            size="sm"
            hasStroke={false}
          />
        </button>
         <div className="min-w-0 flex-1">
           <div className="mb-0.5 flex flex-wrap items-center gap-2">
             <button
               type="button"
               onClick={() => {
                 router.push(`/u/${encodeURIComponent(node.author.username)}`)
               }}
               className="p-0 m-0 bg-transparent border-none cursor-pointer text-left"
               aria-label={`Открыть профиль ${node.author.username}`}
             >
               <span className="text-sm font-semibold">{node.author.name}</span>
             </button>
             {node.author.verified && <VerificationBadge size={14} />}
             <button
               type="button"
               onClick={() => {
                 router.push(`/u/${encodeURIComponent(node.author.username)}`)
               }}
               className="p-0 m-0 bg-transparent border-none cursor-pointer text-left"
               aria-label={`Открыть профиль ${node.author.username}`}
             >
               <span className="text-xs text-muted-foreground">@{node.author.username}</span>
             </button>
             <span className="text-xs text-muted-foreground">· {node.timestamp}</span>
           </div>
           <p className="whitespace-pre-wrap text-sm leading-relaxed">{node.content}</p>
           
            {/* Audio player for voice comments */}
            {node.audioUrl && (
              <div className="mt-2">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-muted-foreground">Voice Comment</span>
                  <span className="text-xs text-muted-foreground" id={`comment-audio-time-${node.id}`}>
                    0:00 / 0:00
                  </span>
                </div>
                <div className="flex items-center space-x-3">
                  {/* Play/Pause Button */}
                  <button
                    type="button"
                    onClick={() => {
                      const audioEl = document.getElementById(`comment-audio-${node.id}`) as HTMLAudioElement;
                      if (!audioEl) return;
                      if (audioEl.paused) {
                        audioEl.play();
                      } else {
                        audioEl.pause();
                      }
                    }}
                    className="p-2 rounded-full hover:bg-secondary/50"
                  >
                    <Play className="w-5 h-5" />
                  </button>
                  
                  {/* Waveform - Click to seek */}
                  <div 
                    className="flex-1 h-4 bg-neutral-800 rounded-full overflow-hidden cursor-pointer relative"
                    onClick={(e) => {
                      const audioEl = document.getElementById(`comment-audio-${node.id}`) as HTMLAudioElement;
                      if (!audioEl) return;
                      const rect = e.currentTarget.getBoundingClientRect();
                      const clickX = e.clientX - rect.left;
                      const width = rect.width;
                      const newTime = (clickX / width) * audioEl.duration;
                      audioEl.currentTime = newTime;
                    }}
                  >
                    <div
                      className="flex h-full w-full bg-secondary/50 transition-all duration-200 absolute left-0"
                      id={`comment-audio-progress-${node.id}`}
                      style={{ width: "0%" }} // Will be updated by timeupdate event
                    />
                  </div>
                  
                  {/* Time */}
                  <span className="text-xs text-muted-foreground" id={`comment-audio-time-${node.id}`}>
                    0:00 / 0:00
                  </span>
                </div>
                {/* Audio element */}
                <audio 
                  id={`comment-audio-${node.id}`}
                  src={node.audioUrl} 
                  preload="none" 
                  className="hidden"
                />
              </div>
            )}
           
           <div className="mt-2 flex items-center gap-3">
            {depth < maxDepth && (
              <button
                type="button"
                onClick={() => setReplyOpen((v) => !v)}
                className="text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                Ответить
              </button>
            )}
            {node.replyCount > 0 && (
              <span className="text-xs text-muted-foreground">
                {node.replyCount} {node.replyCount === 1 ? "ответ" : "ответа"}
              </span>
            )}
            {canDelete && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="flex items-center gap-1 text-xs text-destructive/80 hover:text-destructive"
              >
                {deleting ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Trash2 className="h-3 w-3" />
                )}
                Удалить
              </button>
            )}
          </div>

          {replyError && (
            <p className="mt-1 text-xs text-destructive">{replyError}</p>
          )}

          {replyOpen && (
            <form onSubmit={submitReply} className="mt-3 flex gap-2">
              <input
                type="text"
                value={replyDraft}
                onChange={(e) => setReplyDraft(e.target.value)}
                placeholder={`Ответ @${node.author.username}`}
                className="flex-1 rounded-full border border-border bg-secondary/50 px-3 py-2 text-sm focus:outline-none"
                autoFocus
              />
              <button
                type="submit"
                disabled={!replyDraft.trim() || sending}
                className="rounded-full bg-foreground px-3 py-2 text-xs font-semibold text-background disabled:opacity-40"
              >
                {sending ? "…" : "Отпр."}
              </button>
            </form>
          )}
        </div>
      </div>

      {node.children.length > 0 && (
        <div className="ml-6 border-l border-border/60">
          {node.children.map((child) => (
            <CommentBranch
              key={child.id}
              node={child}
              depth={depth + 1}
              currentUserId={currentUserId}
              onReply={onReply}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </motion.div>
  )
}
