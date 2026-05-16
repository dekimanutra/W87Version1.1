"use client"

import { motion } from "framer-motion"

export type ProfilePostsTab = "posts" | "reposts"

interface ProfilePostsTabsProps {
  active: ProfilePostsTab
  onChange: (tab: ProfilePostsTab) => void
}

export function ProfilePostsTabs({ active, onChange }: ProfilePostsTabsProps) {
  const tabs: { id: ProfilePostsTab; label: string }[] = [
    { id: "posts", label: "Posts" },
    { id: "reposts", label: "Reposts" },
  ]

  return (
    <div className="mt-6 border-t border-border">
      <motion.div className="flex border-b border-border">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`flex-1 py-3 text-sm font-semibold transition-colors relative ${
              active === tab.id
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab.label}
            {active === tab.id && (
              <motion.span
                layoutId="profile-posts-tab"
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-foreground"
              />
            )}
          </button>
        ))}
      </motion.div>
    </div>
  )
}
