"use client"

import { motion } from "framer-motion"
import FollowButton from "./follow-button"
import { Pencil, Link as LinkIcon } from "lucide-react"
import { UserAvatar } from "./user-avatar"
import { VerificationBadge } from "./verification-badge"
import { LevelProgress } from "./level-progress"
import { MusicPlayer } from "./music-player"
import { GamificationBadge } from "./gamification-badge"
import { getLevelColor } from "@/lib/xp"
import type { SocialLinks } from "@/lib/types"

interface ProfileWallProps {
  user: {
    id?: string
    name: string
    username: string
    avatar?: string
    banner?: string
    bio: string
    socialLinks?: SocialLinks
    verified?: boolean
    level: number
    levelProgress: number
    currentXp: number
    xpToNext: number
    followers: number
    following: number
    posts: number
    badges: Array<
      "top-contributor" | "viral" | "rising-star" | "early-adopter"
    >
    music?: {
      trackName: string
      artist: string
      duration: string
    }
  }
  isOwnProfile?: boolean
  /** ID текущего пользователя (для кнопки подписки) */
  currentUserId?: string | null
  onEditProfile?: () => void
  /** Вызывается после успешного follow/unfollow */
  onFollowToggled?: () => Promise<void> | void
  className?: string
}

export function ProfileWall({
  user,
  isOwnProfile = false,
  currentUserId,
  onEditProfile,
  onFollowToggled,
  className = "",
}: ProfileWallProps) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
    >
      <div className="relative">
        {/* Шапка — нижний слой */}
        <div className="relative z-0 h-44 w-full overflow-hidden">
          {user.banner ? (
            <img src={user.banner} alt="" className="h-full w-full object-cover" />
          ) : (
            <motion.div className="absolute inset-0 bg-gradient-to-br from-secondary via-muted to-muted-foreground/30" />
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background via-background/25 to-transparent" />
        </div>

        {/* Аватар и контент — поверх шапки */}
        <div className="relative z-10 px-4">
          <div
            className="relative -mt-14 mb-3 inline-block"
            style={{
              "--level-color": getLevelColor(user.level),
            } as React.CSSProperties}
          >
            <UserAvatar
              src={user.avatar}
              alt={user.name}
              size="xl"
              hasStroke={false}
              className="relative z-10 border-2 [border-color:var(--level-color)/0.8] shadow-[0_0_12px_var(--level-color)] animate-[pulse_3s_cubic-bezier(0.4,0,0.6,1)_infinite]"
            />
          </div>

          <LevelProgress
            level={user.level}
            progress={user.levelProgress}
            currentXp={user.currentXp}
            xpToNext={user.xpToNext}
            className="mb-4"
          />

          <div className="mb-1 flex items-center gap-2">
            <h1 className="text-xl font-bold">{user.name}</h1>
            {user.verified && <VerificationBadge size={18} />}
          </div>

          <p className="mb-3 text-sm text-muted-foreground">@{user.username}</p>

           {user.bio.trim() ? (
             <p className="mb-4 text-sm leading-relaxed">{user.bio.trim()}</p>
           ) : null}

           {(() => {
             const socials = user.socialLinks ?? {}
             const first =
               socials.website ??
               socials.instagram ??
               socials.telegram ??
               socials.twitter ??
               null
             if (!first?.trim()) return null
             const label = first.replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/^@/, "")
             const href = first.startsWith("http") ? first : `https://${first}`
             return (
               <div className="mb-4 flex items-center gap-2">
                 <LinkIcon className="w-4 h-4 text-muted-foreground" />
                 <a
                   href={href}
                   target="_blank"
                   rel="noopener noreferrer"
                   className="text-sm text-neutral-400 hover:text-white transition-colors truncate max-w-[240px]"
                 >
                   {label}
                 </a>
               </div>
             )
           })()}

          <div className="mb-4 flex items-center gap-6">
            <Stat value={user.posts} label="Posts" />
            <Stat value={user.followers} label="Followers" />
            <Stat value={user.following} label="Following" />
          </div>

          {user.badges.length > 0 && (
            <div className="mb-4 flex flex-wrap gap-2">
              {user.badges.map((badge) => (
                <GamificationBadge key={badge} type={badge} />
              ))}
            </div>
          )}

          {user.music && (
            <MusicPlayer
              trackName={user.music.trackName}
              artist={user.music.artist}
              duration={user.music.duration}
              className="mb-4"
            />
          )}

          {isOwnProfile && onEditProfile ? (
            <motion.button
              type="button"
              onClick={onEditProfile}
              className="mb-1 flex w-full items-center justify-center gap-2 rounded-full border border-white/20 bg-white/[0.06] py-2.5 text-sm font-semibold backdrop-blur-md hover:bg-white/10"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <Pencil className="h-4 w-4" />
              Edit Profile
            </motion.button>
          ) : !isOwnProfile ? (
            <FollowButton
              targetUserId={user.id ?? ""}
              currentUserId={currentUserId}
              onToggled={onFollowToggled}
            />
          ) : null}
        </div>
      </div>
    </motion.div>
  )
}

function Stat({ value, label }: { value: number; label: string }) {
  const formatted =
    value >= 1000 ? `${(value / 1000).toFixed(1)}K` : value.toString()

  return (
    <div className="flex items-center gap-1.5">
      <span className="font-semibold">{formatted}</span>
      <span className="text-sm text-muted-foreground">{label}</span>
    </div>
  )
}
