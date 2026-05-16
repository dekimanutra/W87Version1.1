"use client"

import { motion } from "framer-motion"

function Bone({ className = "" }: { className?: string }) {
  return (
    <motion.div
      className={`rounded-lg bg-white/5 ${className}`}
      animate={{ opacity: [0.4, 0.7, 0.4] }}
      transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
    />
  )
}

export function ProfileSkeleton() {
  return (
    <div>
      <Bone className="h-44 w-full rounded-none" />
      <div className="px-4 -mt-12 space-y-4">
        <Bone className="h-24 w-24 rounded-full border-4 border-background" />
        <Bone className="h-2 w-full max-w-[200px]" />
        <Bone className="h-6 w-40" />
        <Bone className="h-4 w-28" />
        <Bone className="h-12 w-full" />
        <div className="flex gap-6">
          <Bone className="h-5 w-16" />
          <Bone className="h-5 w-20" />
          <Bone className="h-5 w-20" />
        </div>
        <Bone className="h-10 w-full rounded-full" />
        <div className="flex gap-2">
          <Bone className="h-9 w-9 rounded-full" />
          <Bone className="h-9 w-9 rounded-full" />
          <Bone className="h-9 w-9 rounded-full" />
        </div>
      </div>
    </div>
  )
}

export function PostsListSkeleton() {
  return (
    <div className="mt-6 border-t border-border divide-y divide-border">
      {[1, 2, 3].map((i) => (
        <div key={i} className="flex gap-3 px-4 py-4">
          <Bone className="h-10 w-10 rounded-full shrink-0" />
          <div className="flex-1 space-y-2">
            <Bone className="h-4 w-32" />
            <Bone className="h-3 w-full" />
            <Bone className="h-3 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  )
}
