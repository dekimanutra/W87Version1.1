"use client"

import { useRef, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { X, Image as ImageIcon, Loader2, Mic } from "lucide-react"
import { UserAvatar } from "./user-avatar"

interface CreatePostProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (payload: { content: string; imageFile?: File; audioFile?: File }) => Promise<void>
  user: {
    name: string
    avatar?: string
  }
  className?: string
}

export function CreatePost({
  isOpen,
  onClose,
  onSubmit,
  user,
  className = "",
}: CreatePostProps) {
  const [content, setContent] = useState("")
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

   // Voice recording state
   const [isRecording, setIsRecording] = useState(false)
   const [audioBlob, setAudioBlob] = useState<Blob | null>(null)
   const [audioUrl, setAudioUrl] = useState<string | null>(null)
   const [secondsElapsed, setSecondsElapsed] = useState(0)
   const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null)
   const [stream, setStream] = useState<MediaStream | null>(null)
   const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null)

   const reset = () => {
     setContent("")
     setImageFile(null)
     if (imagePreview) URL.revokeObjectURL(imagePreview)
     setImagePreview(null)
     setError(null)
     // Clean up recording state
     if (recordingIntervalRef.current) {
       clearInterval(recordingIntervalRef.current)
       recordingIntervalRef.current = null
     }
     if (mediaRecorder && mediaRecorder.state !== "inactive") {
       mediaRecorder.stop()
     }
     if (stream) {
       stream.getTracks().forEach(track => track.stop())
     }
     setIsRecording(false)
     setAudioBlob(null)
     if (audioUrl) URL.revokeObjectURL(audioUrl)
     setAudioUrl(null)
     setSecondsElapsed(0)
     setMediaRecorder(null)
     setStream(null)
   }

  const handleClose = () => {
    reset()
    onClose()
  }

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith("image/")) {
      setError("Можно прикрепить только изображение")
      return
    }
    if (imagePreview) URL.revokeObjectURL(imagePreview)
    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
    setError(null)
  }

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

       // Update timer every second
       recordingIntervalRef.current = setInterval(() => {
         setSecondsElapsed((prev) => {
           const newVal = prev + 1
           if (newVal >= 60) {
             // Auto-stop at 60 seconds
             stopRecording()
           }
           return newVal
         })
       }, 1000)
     } catch (err) {
       console.error("Failed to start recording:", err)
       setError("Не удалось получить доступ к микрофону")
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

  const handleSubmit = async () => {
    if (!content.trim() && !imageFile && !audioBlob) return
    setSubmitting(true)
    setError(null)
    try {
      await onSubmit({
        content: content.trim(),
        imageFile: imageFile ?? undefined,
        audioFile: audioBlob ? new File([audioBlob], `audio_${Date.now()}.webm`, { type: "audio/webm" }) : undefined,
      })
      reset()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не удалось опубликовать")
    } finally {
      setSubmitting(false)
    }
  }

  const canPost = (content.trim().length > 0 || imageFile || audioBlob) && !submitting

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
          />

          <motion.div
            className={`fixed bottom-0 left-1/2 z-50 w-full max-w-lg -translate-x-1/2 bg-background border-t border-border rounded-t-3xl ${className}`}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            style={{ maxHeight: "85vh" }}
          >
            <div className="flex justify-center pt-3 pb-2">
              <div className="w-12 h-1 rounded-full bg-border" />
            </div>

            <div className="flex items-center justify-between px-4 pb-3 border-b border-border">
              <motion.button
                type="button"
                onClick={handleClose}
                className="p-1.5 rounded-full hover:bg-secondary"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
              >
                <X className="w-5 h-5" />
              </motion.button>

              <span className="font-semibold">New Post</span>

              <motion.button
                type="button"
                onClick={handleSubmit}
                disabled={!canPost}
                className={`px-4 py-1.5 rounded-full text-sm font-semibold transition-opacity flex items-center gap-2 ${
                  canPost
                    ? "bg-foreground text-background"
                    : "bg-muted text-muted-foreground"
                }`}
                whileTap={canPost ? { scale: 0.95 } : {}}
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                Post
              </motion.button>
            </div>

            <div className="px-4 py-4 overflow-y-auto">
              <div className="flex gap-3">
                <UserAvatar
                  src={user.avatar}
                  alt={user.name}
                  size="md"
                  hasStroke={false}
                />

                <div className="flex-1 min-w-0">
                  <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="What's happening?"
                    className="w-full bg-transparent resize-none text-foreground placeholder:text-muted-foreground focus:outline-none text-base leading-relaxed min-h-[120px]"
                    autoFocus
                    disabled={submitting}
                  />

                  {imagePreview && (
                    <div className="relative mt-2 rounded-xl overflow-hidden border border-border">
                      <img
                        src={imagePreview}
                        alt="Preview"
                        className="w-full max-h-48 object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setImageFile(null)
                          URL.revokeObjectURL(imagePreview)
                          setImagePreview(null)
                          if (fileInputRef.current) fileInputRef.current.value = ""
                        }}
                        className="absolute top-2 right-2 p-1.5 rounded-full bg-background/80"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {!isRecording && (
                    <div className="mt-2">
                      {audioUrl && (
                        <div className="flex items-center space-x-3">
                          <audio
                            preload="none"
                            src={audioUrl}
                            className="hidden"
                          />
                          <motion.button
                            type="button"
                            onClick={(e) => {
                              const audio = e.currentTarget.previousSibling as HTMLAudioElement
                              if (audio.paused) {
                                audio.play()
                              } else {
                                audio.pause()
                              }
                            }}
                            className="p-2 rounded-full hover:bg-secondary"
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                          >
                            <ImageIcon className="w-4 h-4" />
                          </motion.button>
                          <button
                            type="button"
                            onClick={() => {
                              setAudioBlob(null)
                              URL.revokeObjectURL(audioUrl)
                              setAudioUrl(null)
                            }}
                            className="text-xs text-muted-foreground hover:text-muted"
                          >
                            Remove
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {error && (
                    <p className="text-sm text-destructive mt-2">{error}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 px-4 pb-6 border-t border-border pt-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImagePick}
              />
              <motion.button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-2.5 rounded-full hover:bg-secondary text-muted-foreground"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                aria-label="Add image"
                disabled={submitting}
              >
                <ImageIcon className="w-5 h-5" />
              </motion.button>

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
                aria-label={isRecording ? "Cancel recording" : "Record voice"}
                disabled={submitting}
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

              <div className="flex-1" />

              <span
                className={`text-xs ${
                  content.length > 280 ? "text-destructive" : "text-muted-foreground"
                }`}
              >
                {content.length}/280
              </span>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}