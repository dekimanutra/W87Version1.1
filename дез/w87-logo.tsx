"use client"

import Image from "next/image"
import { motion } from "framer-motion"

interface W87LogoProps {
  className?: string
}

export function W87Logo({ className = "" }: W87LogoProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.8, ease: "easeOut" }}
    >
      <div className={`relative mx-auto h-24 w-48 sm:h-28 sm:w-56 ${className}`}>
        <Image
          src="/logo.jpg"
          alt="W87 Logo"
          fill
          sizes="192px"
          className="object-contain"
        />
      </div>
    </motion.div>
  )
}
