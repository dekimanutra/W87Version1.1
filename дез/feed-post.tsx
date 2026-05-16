"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { motion } from "framer-motion"
import { useRouter } from "next/navigation"

import { CommentThread } from "./comment-thread"
import type { CommentNode } from "@/lib/types"
import {
  Heart,
  MessageCircle,
  Repeat2,
  Share,
  MoreHorizontal,
  Trash2,
  Loader2,
  Play,
  Pause,
} from "lucide-react"
import { UserAvatar } from "./user-avatar"
import { VerificationBadge } from "./verification-badge"
import { getLevelColor } from "@/lib/xp"
import FollowButton from "./follow-button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface FeedPostProps {
  id: string
  authorId: string
  author: {
    name: string
    username: string
    avatar?: string
    verified?: boolean
    xp?: number
    level?: number
  }
  content: string
  imageUrl?: string
  audioUrl?: string
  timestamp: string
  likes: number
  reposts: number
  replies: number
  repostedByMe?: boolean
  showRepostLabel?: boolean
  currentUserId?: string
  onDelete?: (postId: string) => Promise<void>
  likedByMe?: boolean
  onLikeToggle?: (postId: string, liked: boolean) => Promise<void>
  onRepostToggle?: (postId: string, reposted: boolean) => Promise<void>
  onOpenThread?: (postId: string) => void
  commentActions?: {
    onLoad: (postId: string) => Promise<CommentNode[]>
    onReply: (
      postId: string,
      parentId: string | null,
      content: string
    ) => Promise<void>
    onDeleteComment?: (commentId: string) => Promise<void>
  }
  hasReplies?: boolean
  isReply?: boolean
  className?: string
}

export function FeedPost({
  id,
  authorId,
  author,
  content,
  imageUrl,
  audioUrl,
  timestamp,
  likes: initialLikes,
  reposts: initialReposts,
  replies,
  repostedByMe: initialReposted = false,
  likedByMe = false,
  showRepostLabel = false,
  currentUserId,
  onDelete,
  onLikeToggle,
  onRepostToggle,
  onOpenThread,
  commentActions,
  hasReplies = false,
  isReply = false,
  className = "",
}: FeedPostProps) {
    const [liked, setLiked] = useState(likedByMe)
    const [reposted, setReposted] = useState(initialReposted)
    const [likes, setLikes] = useState(initialLikes)
    const [reposts, setReposts] = useState(initialReposts)
    const [deleting, setDeleting] = useState(false)
    const [reposting, setReposting] = useState(false)
    const [threadOpen, setThreadOpen] = useState(false)
    const [comments, setComments] = useState<CommentNode[]>([])
    const [commentsLoading, setCommentsLoading] = useState(false)
    const [commentsError, setCommentsError] = useState<string | null>(null)
    
    // Audio player state
    const audioRef = useRef<HTMLAudioElement | null>(null)
    const [isPlaying, setIsPlaying] = useState(false)
    const [currentTime, setCurrentTime] = useState(0)
    const [duration, setDuration] = useState(0)
    const [waveform, setWaveform] = useState(0)

  const router = useRouter()

  const canDelete = Boolean(

    currentUserId && currentUserId === authorId && onDelete
  )

  useEffect(() => {
    setReposted(initialReposted)
  }, [initialReposted])

  useEffect(() => {
    setReposts(initialReposts)
  }, [initialReposts])

   useEffect(() => {
     setLiked(likedByMe)
   }, [likedByMe])

   // Audio player effect
   useEffect(() => {
     if (!audioUrl) return;

     const audio = audioRef.current;
     if (!audio) return;

     audio.src = audioUrl;
     audio.load();

     const handleTimeUpdate = () => {
       if (audio) {
         setCurrentTime(audio.currentTime);
         // Update waveform progress: (currentTime / duration) * 100
         if (audio.duration) {
           setWaveform((audio.currentTime / audio.duration) * 100);
         }
       }
     };

     const handleLoadedMetadata = () => {
       if (audio) {
         setDuration(audio.duration);
       }
     };

     const handleEnded = () => {
       setIsPlaying(false);
       setCurrentTime(0);
       setWaveform(0);
     };

     audio.addEventListener('timeupdate', handleTimeUpdate);
     audio.addEventListener('loadedmetadata', handleLoadedMetadata);
     audio.addEventListener('ended', handleEnded);

     return () => {
       audio.removeEventListener('timeupdate', handleTimeUpdate);
       audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
       audio.removeEventListener('ended', handleEnded);
     };
   }, [audioUrl])

  const handleLike = async () => {
    const nextLiked = !liked
    const prevLiked = liked
    const prevLikes = likes
    setLiked(nextLiked)
    setLikes((prev) => (nextLiked ? prev + 1 : Math.max(0, prev - 1)))
    if (!onLikeToggle) return

    try {
      await onLikeToggle(id, nextLiked)
    } catch {
      setLiked(prevLiked)
      setLikes(prevLikes)
    }
  }

  const handleRepost = async () => {
    if (!onRepostToggle || reposting) return
    setReposting(true)
    const next = !reposted
    const prevReposted = reposted
    const prevReposts = reposts
    setReposted(next)
    setReposts((prev) => (next ? prev + 1 : Math.max(0, prev - 1)))
    try {
      await onRepostToggle(id, next)
    } catch {
      setReposted(prevReposted)
      setReposts(prevReposts)
    } finally {
      setReposting(false)
    }
  }

  const handleDelete = async () => {
    if (!onDelete || deleting) return
    if (!window.confirm("Удалить этот пост?")) return
    setDeleting(true)
    try {
      await onDelete(id)
    } finally {
      setDeleting(false)
    }
  }

  const loadComments = useCallback(async () => {
    if (!commentActions) return
    setCommentsLoading(true)
    setCommentsError(null)
    try {
      const tree = await commentActions.onLoad(id)
      setComments(tree)
    } catch (err) {
      setCommentsError(err instanceof Error ? err.message : "Ошибка загрузки комментариев")
    } finally {
      setCommentsLoading(false)
    }
  }, [commentActions, id])

  const handleToggleThread = async () => {
    if (commentActions) {
      const next = !threadOpen
      setThreadOpen(next)
      if (next && comments.length === 0) await loadComments()
      return
    }
    onOpenThread?.(id)
  }

    const handleCommentReply = async (parentId: string | null, text: string) => {
      if (!commentActions) return
      await commentActions.onReply(id, parentId, text)
      await loadComments()
    }

    const togglePlay = () => {
      const audio = audioRef.current;
      if (!audio) return;

      if (isPlaying) {
        audio.pause();
      } else {
        // Pause any other audio that might be playing
        document.querySelectorAll('audio').forEach((el) => {
          if (el !== audio && !el.paused) {
            el.pause();
          }
        });
        audio.play();
      }
    };

    const formatTime = (seconds: number) => {
      const mins = Math.floor(seconds / 60);
      const secs = Math.floor(seconds % 60);
      return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    return (
    <div className={`border-b border-border ${className}`}>
    <motion.article
      className="relative flex gap-3 px-4 py-3"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      {isReply && (
        <motion.div className="absolute left-[34px] -top-3 w-0.5 h-3 bg-border" />
      )}

      <div className="flex flex-col items-center">
          <button
            type="button"
            onClick={() => router.push(`/u/${encodeURIComponent(author.username)}`)}
            className="p-0 m-0 bg-transparent border-none cursor-pointer"
            aria-label={`Открыть аккаунт ${author.username}`}
          >
            <div 
              style={{ "--level-color": getLevelColor(author.level ?? 1) } as React.CSSProperties}
              className="relative rounded-full p-[2px]"
            >
              {/* Aura layer inside the wrapper around the avatar */}
              <div className="absolute inset-0 rounded-full border-2 border-[var(--level-color)]/80 shadow-[0_0_8px_var(--level-color)] animate-[pulse_3s_cubic-bezier(0.4,0,0.6,1)_infinite]" />
              
              <UserAvatar
                src={author.avatar}
                alt={author.name}
                size="md"
                hasStroke={false}
                className="relative z-10"
              />
            </div>
          </button>
        {hasReplies && (
          <div className="flex-1 w-0.5 bg-border mt-2 min-h-[20px]" />
        )}
      </div>

      <div className="flex-1 min-w-0">
        {showRepostLabel && (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
            <Repeat2 className="w-3.5 h-3.5" />
            Repost
          </p>
        )}

        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                router?.push(`/u/${encodeURIComponent(author.username)}`)
              }}
              className="p-0 m-0 bg-transparent border-none cursor-pointer text-left"
              aria-label={`Открыть профиль ${author.username}`}
            >
              <span className="font-semibold text-sm truncate">{author.name}</span>
            </button>
            {author.verified && <VerificationBadge size={14} />}
            <button
              type="button"
              onClick={() => {
                router?.push(`/u/${encodeURIComponent(author.username)}`)
              }}
              className="p-0 m-0 bg-transparent border-none cursor-pointer text-left"
              aria-label={`Открыть профиль ${author.username}`}
            >
              <span className="text-muted-foreground text-sm truncate hidden sm:inline">
                @{author.username}
              </span>
            </button>
            <span className="text-muted-foreground text-sm">·</span>
            <span className="text-muted-foreground text-sm">{timestamp}</span>
          </div>

          {currentUserId && currentUserId !== authorId && (
            <div className="ml-3">
              <FollowButton targetUserId={authorId} currentUserId={currentUserId} className="w-auto px-2 py-1 text-xs" />
            </div>
          )}
          {canDelete ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <motion.button
                  type="button"
                  disabled={deleting}
                  className="p-1.5 rounded-full hover:bg-secondary/50 text-muted-foreground disabled:opacity-50"
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                >
                  {deleting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <MoreHorizontal className="w-4 h-4" />
                  )}
                </motion.button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                <DropdownMenuItem
                  variant="destructive"
                  onClick={handleDelete}
                  className="gap-2 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  Удалить
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <motion.button
              type="button"
              className="p-1.5 rounded-full hover:bg-secondary/50 text-muted-foreground"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
            >
              <MoreHorizontal className="w-4 h-4" />
            </motion.button>
          )}
        </div>

        <button
          type="button"
          onClick={handleToggleThread}
          className="text-left w-full text-foreground text-sm leading-relaxed mb-3 whitespace-pre-wrap hover:opacity-90"
        >
          {content}
        </button>

        {imageUrl && (
          <div className="mb-3 rounded-xl overflow-hidden border border-border">
            <img
              src={imageUrl}
              alt=""
              className="w-full max-h-80 object-cover"
            />
          </div>
        )}

        {audioUrl && (
          <div className="mt-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground">Audio Post</span>
              <span className="text-xs text-muted-foreground" id={`audio-time-${id}`}>
                0:00 / 0:00
              </span>
            </div>
             <div className="flex items-center space-x-4">
               {/* Play/Pause Button */}
               <button
                 type="button"
                 onClick={togglePlay}
                 className="p-2 rounded-full hover:bg-secondary/50"
                 aria-label={isPlaying ? "Pause" : "Play"}
               >
                 {isPlaying ? (
                   <Pause className="w-5 h-5" />
                 ) : (
                   <Play className="w-5 h-5" />
                 )}
               </button>
               
               {/* Waveform - Click to seek */}
               <div 
                 className="flex-1 h-4 bg-neutral-800 rounded-full overflow-hidden cursor-pointer"
                 onClick={(e) => {
                   if (!audioRef.current) return;
                   const rect = e.currentTarget.getBoundingClientRect();
                   const clickX = e.clientX - rect.left;
                   const width = rect.width;
                   const newTime = (clickX / width) * audioRef.current.duration;
                   audioRef.current.currentTime = newTime;
                 }}
               >
                 <div
                   className={`flex h-full w-full bg-[${getLevelColor(author.level ?? 1)}] transition-all duration-200`}
                   style={{ width: `${waveform}%` }}
                 />
               </div>
               
               {/* Time */}
               <span className="text-xs text-muted-foreground" id={`audio-time-${id}`}>
                 {formatTime(currentTime)} / {formatTime(duration)}
               </span>
             </div>
            {/* Audio element */}
            <audio ref={audioRef} preload="none" className="hidden" />
          </div>
        )}

        <div className="flex items-center gap-1 -ml-2">
          <ActionButton
            icon={MessageCircle}
            count={replies}
            onClick={handleToggleThread}
            active={threadOpen}
            activeColor="text-sky-400"
            label="Comments"
          />
          <ActionButton
            icon={Repeat2}
            count={reposts}
            active={reposted}
            activeColor="text-green-400"
            onClick={handleRepost}
            disabled={!onRepostToggle || reposting}
            label="Repost"
          />
          <ActionButton
            icon={Heart}
            count={likes}
            active={liked}
            activeColor="text-red-400"
            fill={liked}
            onClick={handleLike}
            label="Like"
          />
          <ActionButton icon={Share} onClick={() => {}} label="Share" />
        </div>

        {(replies > 0 || threadOpen) && (
          <button
            type="button"
            onClick={handleToggleThread}
            className="mt-1 ml-1 text-xs text-muted-foreground hover:text-foreground"
          >
            {threadOpen
              ? "Скрыть ветку"
              : `Показать ветку комментариев${replies > 0 ? ` (${replies})` : ""}`}
          </button>
        )}

        {onOpenThread && commentActions && (
          <button
            type="button"
            onClick={() => onOpenThread(id)}
            className="mt-1 ml-1 block text-xs text-primary hover:underline"
          >
            Открыть полный тред →
          </button>
        )}
      </div>
    </motion.article>

    {threadOpen && commentActions && (
      <CommentThread
        compact
        comments={comments}
        loading={commentsLoading}
        error={commentsError}
        currentUserId={currentUserId}
        onReply={handleCommentReply}
        onDelete={commentActions.onDeleteComment}
      />
    )}
    </div>
  )
}

interface ActionButtonProps {
  icon: React.ElementType
  count?: number
  active?: boolean
  activeColor?: string
  fill?: boolean
  disabled?: boolean
  onClick: () => void
  label: string
}

function ActionButton({
  icon: Icon,
  count,
  active,
  activeColor,
  fill,
  disabled,
  onClick,
  label,
}: ActionButtonProps) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-colors hover:bg-secondary/50 disabled:opacity-50 ${
        active ? activeColor : "text-muted-foreground"
      }`}
      whileHover={{ scale: disabled ? 1 : 1.05 }}
      whileTap={{ scale: disabled ? 1 : 0.9 }}
      aria-label={label}
    >
      <Icon className="w-4 h-4" fill={fill ? "currentColor" : "none"} />
      {count !== undefined && count > 0 && (
        <span className="text-xs">{formatCount(count)}</span>
      )}
    </motion.button>
  )
}

function formatCount(num: number): string {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
  return num.toString()
}
