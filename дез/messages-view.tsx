"use client"

import { motion } from "framer-motion"
import React from "react"

export const MessagesView: React.FC = () => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -50 }}
      transition={{ duration: 0.3 }}
      className="p-2.5 rounded-full bg-foreground text-background disabled:opacity-40"
      whileHover={{ scale: 1.1, backgroundColor: "blue" }}
      whileTap={{ scale: 0.9, backgroundColor: "red" }}
    >
      {/* Содержимое */}
      placeholder
    </motion.div>
  )
}

