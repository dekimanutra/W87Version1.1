"use client"

import { motion } from "framer-motion"
import { Instagram, Send } from "lucide-react"
import type { SocialLinks } from "@/lib/types"

function XIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  )
}

const linkConfig = [
  { key: "twitter" as const, label: "X", Icon: XIcon },
  { key: "instagram" as const, label: "Instagram", Icon: Instagram },
  { key: "telegram" as const, label: "Telegram", Icon: Send },
]

function normalizeUrl(platform: string, value: string) {
  const v = value.trim()
  if (!v) return ""
  if (v.startsWith("http")) return v
  if (platform === "twitter") return `https://x.com/${v.replace(/^@/, "")}`
  if (platform === "instagram")
    return `https://instagram.com/${v.replace(/^@/, "")}`
  if (platform === "telegram")
    return v.startsWith("t.me") ? `https://${v}` : `https://t.me/${v.replace(/^@/, "")}`
  return v
}

export function SocialLinksRow({ links }: { links: SocialLinks }) {
  const items = linkConfig
    .map(({ key, label, Icon }) => {
      const raw = links[key]
      if (!raw?.trim()) return null
      return { key, label, Icon, href: normalizeUrl(key, raw) }
    })
    .filter(Boolean) as Array<{
    key: string
    label: string
    Icon: React.ElementType
    href: string
  }>

  if (items.length === 0) return null

  return (
    <div className="flex flex-wrap gap-2 mb-4">
      {items.map(({ key, label, Icon, href }) => (
        <motion.a
          key={key}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center w-10 h-10 rounded-full border border-white/10 bg-white/[0.04] text-foreground/80 hover:bg-white/10 hover:text-foreground transition-colors"
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.95 }}
          aria-label={label}
        >
          <Icon className="w-4 h-4" />
        </motion.a>
      ))}
    </div>
  )
}
