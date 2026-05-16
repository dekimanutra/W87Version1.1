import { Suspense } from "react"
import { Loader2 } from "lucide-react"
import { HomePage } from "@/components/w87/home-page"

function HomeLoading() {
  return (
    <div className="min-h-screen bg-muted flex items-center justify-center">
      <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
    </div>
  )
}

export default function Page() {
  return (
    <Suspense fallback={<HomeLoading />}>
      <HomePage />
    </Suspense>
  )
}
