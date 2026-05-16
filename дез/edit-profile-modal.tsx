"use client"

import { useEffect, useRef, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { BadgeCheck, X, Camera, Loader2, Instagram, Send } from "lucide-react"
import { VerificationBadge } from "./verification-badge"
import { UserAvatar } from "./user-avatar"
import type { ProfileView, SocialLinks } from "@/lib/types"

export type EditProfilePayload = {
  display_name: string
  username: string
  bio: string
  social_links: SocialLinks
  avatarFile?: File
  bannerFile?: File
  removeAvatar?: boolean
  removeBanner?: boolean
}

interface EditProfileModalProps {
  isOpen: boolean
  onClose: () => void
  profile: ProfileView
  onSave: (payload: EditProfilePayload) => Promise<void>
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  )
}

const socialFields: {
  key: keyof SocialLinks
  label: string
  placeholder: string
  Icon: React.ElementType
}[] = [
  { key: "twitter", label: "X / Twitter", placeholder: "@username", Icon: XIcon },
  { key: "instagram", label: "Instagram", placeholder: "@username", Icon: Instagram },
  { key: "telegram", label: "Telegram", placeholder: "@username", Icon: Send },
]

export function EditProfileModal({
  isOpen,
  onClose,
  profile,
  onSave,
}: EditProfileModalProps) {
  const [displayName, setDisplayName] = useState(profile.name)
  const [username, setUsername] = useState(profile.username)
  const [bio, setBio] = useState(profile.bio)
  const [social, setSocial] = useState<SocialLinks>(profile.socialLinks)
  const [avatarPreview, setAvatarPreview] = useState<string | undefined>(profile.avatar)
  const [avatarFile, setAvatarFile] = useState<File | undefined>()
  const [avatarRemoved, setAvatarRemoved] = useState(false)
  const [bannerPreview, setBannerPreview] = useState<string | undefined>(profile.banner)
  const [bannerFile, setBannerFile] = useState<File | undefined>()
  const [bannerRemoved, setBannerRemoved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [usernameError, setUsernameError] = useState("")
  const avatarRef = useRef<HTMLInputElement>(null)
  const bannerRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!isOpen) return
    setDisplayName(profile.name)
    setUsername(profile.username)
    setBio(profile.bio)
    setSocial(profile.socialLinks)
    setAvatarPreview(profile.avatar)
    setAvatarFile(undefined)
    setAvatarRemoved(false)
    setBannerPreview(profile.banner)
    setBannerFile(undefined)
    setBannerRemoved(false)
    setError(null)
  }, [isOpen, profile])

  const handleAvatar = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file?.type.startsWith("image/")) return
    if (avatarPreview?.startsWith("blob:")) URL.revokeObjectURL(avatarPreview)
    setAvatarFile(file)
    setAvatarRemoved(false)
    setAvatarPreview(URL.createObjectURL(file))
  }

  const handleBanner = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file?.type.startsWith("image/")) return
    if (bannerPreview?.startsWith("blob:")) URL.revokeObjectURL(bannerPreview)
    setBannerFile(file)
    setBannerRemoved(false)
    setBannerPreview(URL.createObjectURL(file))
  }

  const handleRemoveAvatar = () => {
    const confirmed = window.confirm("Удалить аватар? Это действие можно отменить, загрузив новый файл.")
    if (!confirmed) return
    if (avatarPreview?.startsWith("blob:")) URL.revokeObjectURL(avatarPreview)
    setAvatarFile(undefined)
    setAvatarPreview(undefined)
    setAvatarRemoved(true)
  }

  const handleRemoveBanner = () => {
    const confirmed = window.confirm("Удалить баннер? Это действие можно отменить, загрузив новую картинку.")
    if (!confirmed) return
    if (bannerPreview?.startsWith("blob:")) URL.revokeObjectURL(bannerPreview)
    setBannerFile(undefined)
    setBannerPreview(undefined)
    setBannerRemoved(true)
  }

   const handleSave = async () => {
     setSaving(true)
     setError(null)
     setUsernameError("")
     try {
       if (username.length < 5) {
         setUsernameError("Username must be at least 5 characters long")
         setSaving(false)
         return
       }
       await onSave({
         display_name: displayName,
         username,
         bio,
         social_links: social,
         avatarFile,
         bannerFile,
         removeAvatar: avatarRemoved,
         removeBanner: bannerRemoved,
       })
       onClose()
     } catch (err) {
       const msg = err instanceof Error ? err.message : "Не удалось сохранить"
       if (msg.includes("duplicate") || msg.includes("unique")) {
         setError("Этот username уже занят")
       } else {
         setError(msg)
       }
     } finally {
       setSaving(false)
     }
   }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          <div className="fixed inset-0 z-[61] flex items-end sm:items-center justify-center p-4 pointer-events-none">
            <motion.div
              role="dialog"
              aria-modal
              aria-labelledby="edit-profile-title"
              className="pointer-events-auto w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-white/10 bg-black/80 backdrop-blur-xl shadow-2xl shadow-black/50"
              initial={{ opacity: 0, y: 40, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.98 }}
              transition={{ type: "spring", damping: 28, stiffness: 320 }}
              onClick={(e) => e.stopPropagation()}
            >
              <motion.div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 border-b border-white/10 bg-black/60 backdrop-blur-xl">
                <h2 id="edit-profile-title" className="text-lg font-semibold">
                  Edit Profile
                </h2>
                <button
                  type="button"
                  onClick={onClose}
                  className="p-2 rounded-full hover:bg-white/10 text-muted-foreground"
                >
                  <X className="w-5 h-5" />
                </button>
              </motion.div>

              <div className="p-5 space-y-6">
                <motion.div className="relative overflow-visible rounded-2xl border border-white/10">
                 <div className="relative z-0 h-32 overflow-hidden rounded-t-2xl">
                  <button
                    type="button"
                    onClick={() => bannerRef.current?.click()}
                    className="group relative block h-full w-full"
                  >
                    {bannerPreview ? (
                      <img
                        src={bannerPreview}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full bg-gradient-to-br from-secondary via-muted to-muted-foreground/30" />
                    )}
                    <span className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                      <Camera className="h-6 w-6 text-white" />
                    </span>
                  </button>
                  <input
                    ref={bannerRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleBanner}
                  />

                   <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/70 to-transparent" />
                   </div>

                   <motion.div className="relative z-20 px-4 -mt-12">
                     <button
                       type="button"
                       onClick={() => avatarRef.current?.click()}
                       className="group relative inline-block"
                     >
                       <UserAvatar
                         src={avatarPreview}
                         alt={displayName}
                         size="xl"
                         hasStroke={false}
                         className="ring-4 ring-[#0a0a0a] shadow-xl shadow-black/50"
                       />
                       <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                         <Camera className="h-6 w-6 text-white" />
                       </span>
                     </button>
                     <input
                       ref={avatarRef}
                       type="file"
                       accept="image/*"
                       className="hidden"
                       onChange={handleAvatar}
                     />
                   </motion.div>
                   <div className="h-12" aria-hidden />
                 </motion.div>

                 { (avatarPreview || bannerPreview) && (
                   <div className="flex items-center justify-center gap-4 mb-3">
                     {avatarPreview && (
                       <button
                         type="button"
                         onClick={handleRemoveAvatar}
                         className="text-xs font-medium text-neutral-400 hover:text-red-400 transition-colors duration-200"
                       >
                         Удалить аватар
                       </button>
                     )}
                     {bannerPreview && (
                       <button
                         type="button"
                         onClick={handleRemoveBanner}
                         className="text-xs font-medium text-neutral-400 hover:text-red-400 transition-colors duration-200"
                       >
                         Удалить баннер
                       </button>
                     )}
                   </div>
                 )}

                 <p className="text-center text-xs text-white/40">
                   Нажми на шапку или аватар, чтобы изменить
                 </p>

                <Field
                  label="Display Name"
                  value={displayName}
                  onChange={setDisplayName}
                  placeholder="Имя и фамилия"
                />
                 <Field
                   label="Username"
                   value={username}
                   onChange={setUsername}
                   placeholder="nickname"
                   prefix="@"
                   error={usernameError}
                 />

                <motion.div>
                  <label className="text-xs text-white/50 uppercase tracking-wider mb-2 block">
                    Bio
                  </label>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    rows={3}
                    maxLength={160}
                    placeholder="Кратко о себе"
                    className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 text-foreground placeholder:text-white/30 focus:outline-none focus:border-white/30 resize-none text-sm"
                  />
                  <p className="text-right text-xs text-white/30 mt-1">{bio.length}/160</p>
                </motion.div>

                <motion.div className="space-y-3">
                  <p className="text-xs text-white/50 uppercase tracking-wider">Social Links</p>
                  {socialFields.map(({ key, placeholder, Icon }) => (
                    <motion.div key={key} className="relative">
                      <Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                      <input
                        type="text"
                        value={social[key] ?? ""}
                        onChange={(e) =>
                          setSocial((s) => ({ ...s, [key]: e.target.value }))
                        }
                        placeholder={placeholder}
                        className="w-full pl-10 pr-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-white/30"
                      />
                    </motion.div>
                  ))}
                </motion.div>

                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <VerificationBadge size={18} />
                    <div>
                      <p className="text-sm font-medium">Верификация</p>
                      <p className="text-xs text-white/45">
                        {profile.verified
                          ? "Профиль подтверждён"
                          : "Официальная галочка рядом с именем"}
                      </p>
                    </div>
                  </div>
                  {!profile.verified && (
                    <button
                      type="button"
                      onClick={() => {}}
                      className="flex w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.04] py-2.5 text-sm font-medium text-foreground hover:bg-white/[0.08]"
                    >
                      <BadgeCheck className="h-4 w-4" />
                      Запросить верификацию профиля
                    </button>
                  )}
                </div>

                {error && <p className="text-sm text-red-400 text-center">{error}</p>}

                <motion.button
                  type="button"
                  disabled={saving}
                  onClick={handleSave}
                  whileTap={{ scale: 0.98 }}
                  className="w-full py-3.5 rounded-full bg-white text-black font-semibold text-sm disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  Save
                </motion.button>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  )
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  prefix,
  error,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  prefix?: string
  error?: string
}) {
  return (
    <motion.div>
      <label className="text-xs text-white/50 uppercase tracking-wider mb-2 block">
        {label}
      </label>
      <motion.div className="relative">
        {prefix && (
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40 text-sm">
            {prefix}
          </span>
        )}
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full py-3 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-white/30 ${prefix ? "pl-9 pr-4" : "px-4"}`}
        />
        {error && <p className="text-sm text-red-400 mt-1">{error}</p>}
      </motion.div>
    </motion.div>
  )
}
