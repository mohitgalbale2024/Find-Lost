"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { Send, Image as ImageIcon, X, Check, CheckCheck, Bot, Sparkles, MapPin, Calendar, Search, ArrowRight, Lightbulb, Camera, RefreshCw, AlertTriangle, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import {
  sendChatAI,
  loadConversation,
  appendUserMessage,
  appendAssistantMessage,
  getOrCreateThreadId,
  type ChatTurn,
  type PersistedChatMessage,
} from "./actions"
import type { RankedMatch } from "@/lib/gemini-chat"
import Link from "next/link"

const AI_USER_ID = "ai-assistant"
const LS_CHAT_KEY = "finding-ai:chat-history:v1"
const LS_THREAD_KEY = "finding-ai:chat-thread:v1"

interface Message {
  id: number | string
  conversation_id: string
  sender_id: string
  sender_role?: "user" | "human-peer" | "assistant"
  content?: string
  image_url?: string
  matches?: RankedMatch[]
  follow_up_questions?: string[]
  suggestions?: string[]
  created_at: string
  seen_by?: string[]
}

type LocalChatEntry = {
  id: number | string
  conversation_id: string
  sender_id: string
  sender_role?: "user" | "human-peer" | "assistant"
  content?: string
  image_url?: string
  matches?: RankedMatch[]
  follow_up_questions?: string[]
  suggestions?: string[]
  created_at: string
  seen_by?: string[]
}

function readLocalHistory(): LocalChatEntry[] {
  if (typeof window === "undefined") return []
  try {
    const raw = window.localStorage.getItem(LS_CHAT_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeLocalHistory(entries: LocalChatEntry[]) {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(LS_CHAT_KEY, JSON.stringify(entries))
  } catch {
    /* ignore quota */
  }
}

function readLocalThread(): string {
  if (typeof window === "undefined") return ""
  try {
    return window.localStorage.getItem(LS_THREAD_KEY) ?? ""
  } catch {
    return ""
  }
}

function writeLocalThread(threadId: string) {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(LS_THREAD_KEY, threadId)
  } catch {
    /* ignore */
  }
}

const SUGGESTION_CHIPS = [
  "I lost my wallet.",
  "I found a laptop.",
  "Show recently found items.",
  "Search by location.",
  "Find my water bottle.",
  "Report a lost item.",
]

const formatDate = (dateLike: string | null | undefined) => {
  if (!dateLike) return ""
  try {
    return new Date(dateLike).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    })
  } catch {
    return String(dateLike)
  }
}

function ConfidenceBadge({ score }: { score: number }) {
  const variant =
    score >= 85
      ? "success"
      : score >= 70
      ? "default"
      : score >= 55
      ? "warning"
      : score >= 30
      ? "outline"
      : "secondary"
  return (
    <Badge
      variant={variant as "success" | "default" | "warning" | "outline" | "secondary"}
      className={cn(
        "text-[11px] font-semibold tracking-wide",
        score >= 30 && score < 55 && "border-amber-400/70 text-amber-700 bg-amber-50 hover:bg-amber-50"
      )}
    >
      {score}% match
    </Badge>
  )
}

function MatchCard({ match }: { match: RankedMatch }) {
  const { hit, overall_score, reason, visual_score } = match
  const detailsHref = `/dashboard/reports/${hit.type}/${hit.id}`
  const firstImage = hit.images?.[0]
  return (
    <div className="rounded-[16px] border border-border bg-white shadow-card p-4 space-y-3 transition-all hover:shadow-card-hover hover:-translate-y-0.5">
      <div className="flex items-start gap-3">
        <div className="h-16 w-16 shrink-0 rounded-[12px] border border-border bg-secondary/10 overflow-hidden flex items-center justify-center">
          {firstImage ? (
            <img
              src={firstImage}
              alt={hit.item_name}
              className="h-full w-full object-cover"
            />
          ) : (
            <Search className="h-6 w-6 text-muted-foreground" />
          )}
        </div>
        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <h4 className="font-semibold text-[15px] leading-tight tracking-tight text-foreground">
              {hit.item_name}
            </h4>
            <div className="flex items-center gap-1.5 flex-wrap">
              {visual_score >= 50 && (
                <Badge
                  variant="default"
                  className="text-[11px] font-semibold tracking-wide bg-indigo-600 hover:bg-indigo-600/90 text-white"
                  title={`AI photo-to-photo similarity: ${visual_score}%`}
                >
                  <Camera className="h-3 w-3 mr-1" /> Visual {visual_score}%
                </Badge>
              )}
              <ConfidenceBadge score={overall_score} />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-primary/80" />
              {hit.building || hit.location}
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-primary/80" />
              {formatDate(hit.date || hit.created_at)}
            </span>
            <Badge variant={hit.type === "lost" ? "destructive" : "success"} className="text-[10px] font-semibold tracking-wide">
              {hit.type === "lost" ? "Lost" : "Found"}
            </Badge>
          </div>
          <p className="text-[12.5px] leading-relaxed text-[hsl(215_16%_47%)]">
            {reason}
          </p>
        </div>
      </div>
      <div className="flex items-center justify-between pt-1">
        <div className="flex flex-wrap gap-1.5">
          {hit.color && (
            <Badge variant="outline" className="text-[10.5px] font-medium">
              {hit.color}
            </Badge>
          )}
          {hit.brand && (
            <Badge variant="outline" className="text-[10.5px] font-medium">
              {hit.brand}
            </Badge>
          )}
          {hit.category && (
            <Badge variant="outline" className="text-[10.5px] font-medium">
              {hit.category}
            </Badge>
          )}
        </div>
        <Link href={detailsHref} className="inline-flex items-center">
          <Button size="sm" variant="default" className="h-8 text-[12.5px] rounded-[10px] px-3.5">
            View details <ArrowRight className="ml-1 h-3.5 w-3.5" />
          </Button>
        </Link>
      </div>
    </div>
  )
}

function persistedToMessage(threadId: string, m: PersistedChatMessage): Message {
  return {
    id: m.id,
    conversation_id: threadId,
    sender_id: m.role === "user" ? "me" : AI_USER_ID,
    sender_role: m.role === "user" ? "user" : "assistant",
    content: m.content,
    image_url: m.image_ref?.url,
    matches: m.matches,
    follow_up_questions: m.follow_up_questions,
    suggestions: m.suggestions,
    created_at: m.created_at ?? new Date().toISOString(),
    seen_by: m.role === "user" ? [] : ["me"],
  }
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [newMessage, setNewMessage] = useState("")
  const [isTyping, setIsTyping] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [aiThinking, setAiThinking] = useState(false)
  const [threadId, setThreadId] = useState<string>("")
  const [loadingHistory, setLoadingHistory] = useState(true)
  const [retryCount, setRetryCount] = useState(0)
  const [persistError, setPersistError] = useState<string | null>(null)
  const [pendingImage, setPendingImage] = useState<{
    base64Data: string
    mimeType: string
    filename: string
    dataUrl: string
  } | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const nextId = useRef(1)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const sendInFlight = useRef(false)

  const scrollToBottom = useCallback(() => {
    requestAnimationFrame(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" })
    })
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages, isTyping, aiThinking, loadingHistory, persistError, scrollToBottom])

  useEffect(() => {
    const t = setTimeout(scrollToBottom, 400)
    return () => clearTimeout(t)
  }, [scrollToBottom])

  useEffect(() => {
    const local = readLocalHistory()
    const localThread = readLocalThread()
    if (local.length > 0) {
      setMessages(local as Message[])
      nextId.current = local.length + 1
      if (localThread) setThreadId(localThread)
    }
    setLoadingHistory(false)
  }, [])

  useEffect(() => {
    let cancelled = false
    async function bootstrap() {
      try {
        const conv = await loadConversation()
        if (cancelled) return
        if (!conv.ok) {
          setPersistError(conv.error)
          return
        }
        const newThreadId = conv.data.thread_id || ""
        if (newThreadId) {
          setThreadId(newThreadId)
          writeLocalThread(newThreadId)
        }
        if (conv.data.messages.length > 0) {
          const mapped = conv.data.messages.map((m) =>
            persistedToMessage(newThreadId || "", m)
          )
          setMessages((prev) => {
            const existingIds = new Set(prev.map((p) => String(p.id)))
            const merged = [
              ...prev,
              ...mapped.filter((m) => !existingIds.has(String(m.id))),
            ]
            writeLocalHistory(merged as LocalChatEntry[])
            nextId.current = merged.length + 1
            return merged
          })
        }
      } catch (e) {
        setPersistError(e instanceof Error ? e.message : String(e))
      }
    }
    if (retryCount > 0) bootstrap()
    else bootstrap()
    return () => {
      cancelled = true
    }
  }, [retryCount])

  useEffect(() => {
    if (messages.length > 0) {
      writeLocalHistory(messages as LocalChatEntry[])
    }
  }, [messages])

  const aiMessageCount = messages.filter((m) => m.sender_id === AI_USER_ID).length
  const suggestionsOnly = aiMessageCount === 0

  const toAIMessageHistory = (): ChatTurn[] => {
    const out: ChatTurn[] = []
    for (const m of messages) {
      if (m.sender_role === "user") {
        if (m.content) out.push({ role: "user", content: m.content })
      } else if (m.sender_id === AI_USER_ID || m.sender_role === "assistant") {
        const parts: string[] = []
        if (m.content) parts.push(m.content)
        if (m.matches?.length) parts.push(`(Returned ${m.matches.length} match cards)`)
        if (parts.length) out.push({ role: "assistant", content: parts.join(" ") })
      }
    }
    return out
  }

  const ensureThread = async (): Promise<string> => {
    if (threadId && isUUID(threadId)) return threadId
    const res = await getOrCreateThreadId()
    if (res.ok) {
      writeLocalThread(res.data)
      setThreadId(res.data)
      return res.data
    }
    setPersistError(res.error)
    const local = readLocalThread()
    const fallback =
      local && isUUID(local) ? local : `local-thread-${Date.now()}`
    writeLocalThread(fallback)
    setThreadId(fallback)
    return fallback
  }

  function isUUID(s: string): boolean {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)
  }

  const sendMessage = async (text: string, includePendingImage = true) => {
    const content = text.trim()
    const imageToSend = includePendingImage ? pendingImage : null
    if (!content && !imageToSend) return
    if (aiThinking || sendInFlight.current) return
    sendInFlight.current = true

    let activeThreadId = threadId
    try {
      activeThreadId = await ensureThread()
    } catch (e) {
      setPersistError(e instanceof Error ? e.message : String(e))
    }

    const userMsg: Message = {
      id: `local-u-${nextId.current++}`,
      conversation_id: activeThreadId || "local-thread",
      sender_id: "me",
      sender_role: "user",
      content: content || undefined,
      image_url: imageToSend?.dataUrl,
      created_at: new Date().toISOString(),
      seen_by: [],
    }
    setMessages((prev) => [...prev, userMsg])
    setNewMessage("")
    setPendingImage(null)
    if (fileInputRef.current) fileInputRef.current.value = ""
    setAiThinking(true)
    setIsTyping(true)

    try {
      const history = toAIMessageHistory()
      const aiImage = imageToSend
        ? {
            base64Data: imageToSend.base64Data,
            mimeType: imageToSend.mimeType,
            filename: imageToSend.filename,
          }
        : undefined
      const useServerThread = activeThreadId && isUUID(activeThreadId)
      const [userSave, res] = await Promise.all([
        useServerThread
          ? appendUserMessage(activeThreadId, {
              content: content || undefined,
              image_url: imageToSend?.dataUrl,
            })
          : Promise.resolve({ ok: false as const, error: "Using local history" }),
        sendChatAI(content, history, aiImage),
      ])
      if (!userSave.ok && userSave.error !== "Using local history") setPersistError(userSave.error)
      const finalMessage: Message = {
        id: `local-a-${nextId.current++}`,
        conversation_id: activeThreadId || "local-thread",
        sender_id: AI_USER_ID,
        sender_role: "assistant",
        content: res.intro,
        matches: res.matches,
        follow_up_questions: res.follow_up_questions,
        suggestions: res.suggestions,
        created_at: new Date().toISOString(),
        seen_by: ["me"],
      }
      setMessages((prev) => [...prev, finalMessage])
      if (useServerThread) {
        const aiSave = await appendAssistantMessage(activeThreadId, res)
        if (!aiSave.ok) setPersistError(aiSave.error)
      }
    } catch (e) {
      const err = e instanceof Error ? e.message : "Failed to get AI response"
      const finalMessage: Message = {
        id: `local-a-${nextId.current++}`,
        conversation_id: activeThreadId || "local-thread",
        sender_id: AI_USER_ID,
        sender_role: "assistant",
        content: `I couldn't process that right now. ${err}`,
        created_at: new Date().toISOString(),
        seen_by: ["me"],
      }
      setMessages((prev) => [...prev, finalMessage])
    } finally {
      sendInFlight.current = false
      setAiThinking(false)
      setIsTyping(false)
    }
  }

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!newMessage.trim() && !pendingImage) return
    await sendMessage(newMessage, true)
  }

  const fileToBase64 = (file: File): Promise<{ base64Data: string; dataUrl: string }> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onerror = () => reject(reader.error)
      reader.onload = () => {
        const dataUrl = String(reader.result)
        const commaIdx = dataUrl.indexOf(",")
        const base64Data = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl
        resolve({ base64Data, dataUrl })
      }
      reader.readAsDataURL(file)
    })

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith("image/")) return
    setUploadingImage(true)
    try {
      const { base64Data, dataUrl } = await fileToBase64(file)
      setPendingImage({
        base64Data,
        mimeType: file.type || "image/jpeg",
        filename: file.name || `upload-${Date.now()}.jpg`,
        dataUrl,
      })
    } finally {
      setUploadingImage(false)
    }
  }

  const removePendingImage = () => {
    setPendingImage(null)
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  const formatTime = (dateString: string) =>
    new Date(dateString).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })

  const avatarFor = (senderId: string) => {
    if (senderId === "me") return "Me"
    if (senderId === AI_USER_ID) return "AI"
    return "JD"
  }

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)]">
      <Card className="flex-1 flex flex-col overflow-hidden">
        {/* Chat Header */}
        <CardHeader className="border-b border-border flex flex-row items-center justify-between pb-3">
          <div className="flex items-center gap-3">
            <Avatar className="ai-card-gradient ring-2 ring-white shadow-[0_4px_14px_-4px_rgb(37_99_235/0.45)]">
              <AvatarFallback className="bg-transparent text-white text-[13px] font-semibold tracking-wide">
                <Sparkles className="h-4 w-4 mr-1" /> AI
              </AvatarFallback>
            </Avatar>
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                Finding AI Assistant
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                Campus Lost &amp; Found · Online · Powered by Gemini
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="ghost"
              className="h-8 rounded-[10px] text-[12px]"
              onClick={() => {
                if (!confirm("Clear all chat history on this device?")) return
                writeLocalHistory([])
                setMessages([])
                nextId.current = 1
              }}
              title="Clear chat history (local)"
              disabled={aiThinking || messages.length === 0}
            >
              <Trash2 className="h-3.5 w-3.5 mr-1.5" />
              Clear
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-8 rounded-[10px] text-[12px]"
              onClick={() => setRetryCount((c) => c + 1)}
              title="Reload conversation from database"
              disabled={loadingHistory}
            >
              <RefreshCw className={cn("h-3.5 w-3.5 mr-1.5", loadingHistory && "animate-spin")} />
              {loadingHistory ? "Loading…" : "Sync"}
            </Button>
            <Badge variant="outline" className="text-[11px] font-medium hidden sm:inline-flex">
              <Bot className="h-3 w-3 mr-1.5" /> AI assisted
            </Badge>
          </div>
        </CardHeader>

        {persistError && (
          <div className="border-b border-blue-200/70 bg-blue-50 px-4 py-2.5 flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 text-blue-600 mt-0.5 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-[12.5px] font-semibold text-blue-800">
                Using local history: {persistError}
              </p>
              <p className="text-[11.5px] text-blue-700 mt-0.5">
                Your chat is saved on this device. Sign in to sync history across devices. Click <span className="font-semibold">Sync</span> to retry the server.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPersistError(null)}
              className="text-blue-700/80 hover:text-blue-800 shrink-0"
              aria-label="Dismiss"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Suggestion chips - visible at start */}
        {!loadingHistory && suggestionsOnly && (
          <div className="px-4 pt-3 pb-1 border-b border-border/80 bg-secondary/30">
            <div className="flex items-center gap-2 mb-2 text-[12.5px] text-muted-foreground font-medium">
              <Lightbulb className="h-3.5 w-3.5 text-primary/80" />
              Try one of these
            </div>
            <div className="flex gap-2 flex-wrap pb-1">
              {SUGGESTION_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => sendMessage(chip, false)}
                  className="inline-flex items-center rounded-[10px] border border-border bg-white hover:bg-primary/5 hover:border-primary/30 hover:text-primary px-3 py-1.5 text-[12.5px] font-medium text-foreground transition-colors shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
                  disabled={aiThinking}
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Messages Area */}
        <CardContent className="flex-1 p-4 overflow-hidden">
          <div className="h-full overflow-y-auto pr-2 nice-scroll">
            <div className="flex flex-col gap-4 pb-2 pt-1">
              {loadingHistory && messages.length === 0 && (
                <div className="flex justify-start gap-3">
                  <Avatar className="h-8 w-8 mt-1 ai-card-gradient ring-2 ring-white shrink-0">
                    <AvatarFallback className="bg-transparent text-white">
                      <Sparkles className="h-3.5 w-3.5" />
                    </AvatarFallback>
                  </Avatar>
                  <div className="bg-white border border-border rounded-2xl px-4 py-3 rounded-tl-none shadow-card">
                    <div className="text-[11.5px] font-semibold text-primary mb-2 uppercase tracking-wide">
                      Loading your history
                    </div>
                    <div className="flex gap-1.5">
                      <div className="h-2 w-2 bg-primary/60 rounded-full animate-bounce" />
                      <div className="h-2 w-2 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: "0.15s" }} />
                      <div className="h-2 w-2 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: "0.3s" }} />
                    </div>
                  </div>
                </div>
              )}

              {messages.map((message) => {
                const isUser = message.sender_role === "user"
                const isAI = message.sender_id === AI_USER_ID
                return (
                  <div
                    key={message.id}
                    className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}
                  >
                    {!isUser && (
                      <Avatar className={`h-8 w-8 mt-1 shrink-0 ${isAI ? "ai-card-gradient ring-2 ring-white" : ""}`}>
                        <AvatarFallback className={isAI ? "bg-transparent text-white text-[11px] font-semibold" : ""}>
                          {isAI ? <Sparkles className="h-3.5 w-3.5" /> : avatarFor(message.sender_id)}
                        </AvatarFallback>
                      </Avatar>
                    )}
                    <div
                      className={`max-w-[82%] md:max-w-[75%] ${
                        isUser ? "items-end" : "items-start"
                      } flex flex-col gap-2`}
                    >
                      {(message.content || message.image_url) && (
                        <div
                          className={`rounded-2xl px-4 py-2.5 border ${
                            isUser
                              ? "bg-primary text-primary-foreground rounded-tr-none border-primary shadow-[0_1px_2px_0_rgb(37_99_235/0.16),0_4px_12px_-4px_rgb(37_99_235/0.22)]"
                              : isAI
                              ? "bg-white text-foreground rounded-tl-none border-border shadow-card"
                              : "bg-muted text-foreground rounded-tl-none border-transparent"
                          }`}
                        >
                          {message.image_url && (
                            <div className="mb-2">
                              <img
                                src={message.image_url}
                                alt="Uploaded"
                                className="max-h-60 rounded-lg object-cover"
                              />
                            </div>
                          )}
                          {message.content && (
                            <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
                          )}
                        </div>
                      )}

                      {message.matches && message.matches.length > 0 && (
                        <div className="w-full space-y-3 mt-1">
                          {message.matches.map((match) => (
                            <MatchCard key={`${match.hit.id}-${match.hit.type}`} match={match} />
                          ))}
                        </div>
                      )}

                      {message.follow_up_questions && message.follow_up_questions.length > 0 && (
                        <div className="w-full rounded-[14px] border border-primary/20 bg-primary/5 p-3 space-y-2">
                          <p className="text-[12.5px] font-semibold text-primary flex items-center gap-1.5">
                            <Lightbulb className="h-3.5 w-3.5" /> To narrow it down:
                          </p>
                          <ul className="space-y-1.5 text-[13px] text-muted-foreground pl-0.5">
                            {message.follow_up_questions.map((q, i) => (
                              <li key={i} className="flex items-start gap-2">
                                <span className="mt-0.5 h-1.5 w-1.5 rounded-full bg-primary/70 shrink-0" />
                                <button
                                  type="button"
                                  onClick={() => !aiThinking && sendMessage(q)}
                                  className="text-left hover:text-primary underline-offset-2 hover:underline disabled:opacity-60 disabled:cursor-not-allowed"
                                  disabled={aiThinking}
                                >
                                  {q}
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {message.suggestions && message.suggestions.length > 0 && (
                        <div className="w-full flex flex-wrap gap-1.5">
                          {message.suggestions.map((s, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() => !aiThinking && sendMessage(s)}
                              className="inline-flex items-center rounded-[10px] border border-border bg-background hover:bg-primary/5 hover:border-primary/30 hover:text-primary px-2.5 py-1 text-[12px] font-medium transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                              disabled={aiThinking}
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center gap-1">
                        <span className="text-xs text-muted-foreground">
                          {formatTime(message.created_at)}
                        </span>
                        {isUser && (
                          message.seen_by && message.seen_by.length > 0 ? (
                            <CheckCheck className="h-3 w-3 text-primary" />
                          ) : (
                            <Check className="h-3 w-3 text-muted-foreground" />
                          )
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}

              {/* Typing / Thinking Indicator */}
              {(isTyping || aiThinking) && (
                <div className="flex gap-3 justify-start">
                  <Avatar className="h-8 w-8 mt-1 ai-card-gradient ring-2 ring-white shrink-0">
                    <AvatarFallback className="bg-transparent text-white">
                      <Sparkles className="h-3.5 w-3.5" />
                    </AvatarFallback>
                  </Avatar>
                  <div className="bg-white border border-border rounded-2xl px-4 py-3 rounded-tl-none shadow-card">
                    <div className="text-[11.5px] font-semibold text-primary mb-2 uppercase tracking-wide">
                      {aiThinking ? "Searching reports" : "Thinking"}
                    </div>
                    <div className="flex gap-1.5">
                      <div className="h-2 w-2 bg-primary/60 rounded-full animate-bounce" />
                      <div
                        className="h-2 w-2 bg-primary/60 rounded-full animate-bounce"
                        style={{ animationDelay: "0.15s" }}
                      />
                      <div
                        className="h-2 w-2 bg-primary/60 rounded-full animate-bounce"
                        style={{ animationDelay: "0.3s" }}
                      />
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          </div>
        </CardContent>

        {/* Message Input */}
        <div className="p-4 border-t border-border bg-background/70 backdrop-blur">
          {pendingImage && (
            <div className="mb-3 inline-flex items-start gap-2 rounded-[14px] border border-border bg-white p-2 shadow-sm">
              <div className="relative shrink-0">
                <img
                  src={pendingImage.dataUrl}
                  alt="Pending upload"
                  className="h-20 w-20 rounded-[10px] object-cover border border-border"
                />
                <button
                  type="button"
                  onClick={removePendingImage}
                  className="absolute -right-2 -top-2 h-6 w-6 flex items-center justify-center rounded-full bg-destructive text-white shadow-md hover:bg-destructive/90 transition-colors"
                  aria-label="Remove photo"
                  disabled={aiThinking}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex flex-col justify-between h-20 py-1 min-w-0">
                <div className="flex flex-col">
                  <span className="text-[12.5px] font-semibold text-foreground">Photo attached</span>
                  <span className="text-[11px] text-muted-foreground truncate max-w-[220px]">
                    {pendingImage.filename}
                  </span>
                </div>
                <span className="text-[11px] text-primary/80 font-medium inline-flex items-center gap-1">
                  <Sparkles className="h-3 w-3" /> AI will analyze this photo to find matches
                </span>
              </div>
            </div>
          )}
          <form onSubmit={handleSendMessage} className="flex gap-2">
            <input
              ref={fileInputRef}
              type="file"
              id="image-upload"
              accept="image/*"
              className="hidden"
              onChange={handleImageUpload}
              disabled={uploadingImage || aiThinking}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingImage || aiThinking || !!pendingImage}
              title="Upload photo"
            >
              {uploadingImage ? (
                <div className="h-4 w-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              ) : (
                <ImageIcon className="h-5 w-5" />
              )}
            </Button>
            <Input
              placeholder="Describe your lost or found item naturally…"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault()
                  handleSendMessage()
                }
              }}
              className="flex-1"
            />
            <Button
              type="submit"
              size="icon"
              disabled={(!newMessage.trim() && !pendingImage) || aiThinking}
            >
              {aiThinking ? (
                <div className="h-4 w-4 border-2 border-background border-t-transparent rounded-full animate-spin" />
              ) : (
                <Send className="h-5 w-5" />
              )}
            </Button>
          </form>
          <p className="mt-2 text-[11px] text-muted-foreground flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5">
              <Bot className="h-3 w-3" /> AI responses use your campus database and may recommend matches.
            </span>
            <span>Press Enter to send</span>
          </p>
        </div>
      </Card>
    </div>
  )
}
