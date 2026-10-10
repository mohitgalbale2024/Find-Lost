"use server"

import { generateAIResponse, type AIResponse, type ChatImageInput } from "@/lib/gemini-chat"
import { createServerClient, type CookieOptions } from "@supabase/ssr"
import { createClient } from "@supabase/supabase-js"
import { cookies } from "next/headers"

export type ChatTurn = { role: "user" | "assistant"; content: string }

export type StoredImageRef = { url: string; name?: string }

export type PersistedChatMessage = {
  id: number | string
  role: "user" | "assistant"
  content?: string
  image_ref?: StoredImageRef
  matches?: AIResponse["matches"]
  follow_up_questions?: string[]
  suggestions?: string[]
  created_at?: string
}

export type LoadedConversation = {
  thread_id: string
  messages: PersistedChatMessage[]
}

type PersistResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string }

async function createCookieAwareClient() {
  const cookieStore = await cookies()
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet: { name: string; value: string; options?: CookieOptions }[]) {
        try {
          for (const c of cookiesToSet) {
            cookieStore.set(c.name, c.value, c.options)
          }
        } catch {
          // setAll is called during mutations on server actions that already returned — ignore
        }
      },
    },
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

function createServiceClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const supabaseServiceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PRIVATE_SUPABASE_SERVICE_ROLE_KEY ?? ""
  if (!supabaseServiceKey) return null
  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

export async function getOrCreateThreadId(): Promise<PersistResult<string>> {
  try {
    const client = await createCookieAwareClient()
    const {
      data: { user },
      error: authError,
    } = await client.auth.getUser()
    if (authError || !user?.id) {
      return { ok: false, error: authError?.message ?? "Not authenticated" }
    }
    const service = createServiceClient() ?? client
    const { data: rows, error } = await (service)
      .from("ai_chat_threads")
      .select("id")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(1)
    if (!error && rows?.length) {
      return { ok: true, data: String(rows[0].id) }
    }
    const { data: inserted, error: insError } = await (service)
      .from("ai_chat_threads")
      .insert({ user_id: user.id, title: "Chat with Finding AI" })
      .select("id")
      .single()
    if (insError || !inserted?.id) {
      return { ok: false, error: insError?.message ?? "Failed to create chat thread" }
    }
    return { ok: true, data: String(inserted.id) }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

export async function loadConversation(): Promise<PersistResult<LoadedConversation>> {
  try {
    const thread = await getOrCreateThreadId()
    if (!thread.ok) return { ok: false, error: thread.error }
    const threadId = thread.data
    const service = createServiceClient() ?? (await createCookieAwareClient())
    const { data, error } = await (service)
      .from("ai_chat_messages")
      .select("*")
      .eq("thread_id", threadId)
      .order("created_at", { ascending: true })
    if (error) return { ok: false, error: error.message ?? "Failed to load messages" }
    const messages: PersistedChatMessage[] = (data ?? []).map((row: Record<string, unknown>) => ({
      id: row.id as number | string,
      role: row.sender_role === "user" ? "user" : "assistant",
      content: (row.content as string) ?? undefined,
      image_ref: row.image_url
        ? { url: row.image_url as string, name: (row.image_url as string).split("/").pop() ?? "attached-image" }
        : undefined,
      matches: (row.matches as AIResponse["matches"]) ?? undefined,
      follow_up_questions: (row.follow_up_questions as string[]) ?? undefined,
      suggestions: (row.suggestions as string[]) ?? undefined,
      created_at: row.created_at as string | undefined,
    }))
    return { ok: true, data: { thread_id: threadId, messages } }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

export async function appendUserMessage(
  threadId: string | null,
  payload: {
    content?: string
    image_url?: string
  }
): Promise<PersistResult<string>> {
  if (!threadId) return { ok: false, error: "No chat thread" }
  try {
    const service = createServiceClient() ?? (await createCookieAwareClient())
    const { error } = await (service).from("ai_chat_messages").insert({
      thread_id: threadId,
      sender_role: "user",
      content: payload.content ?? null,
      image_url: payload.image_url ?? null,
    })
    if (error) return { ok: false, error: error.message ?? "Failed to save your message" }
    return { ok: true, data: threadId }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

export async function appendAssistantMessage(
  threadId: string | null,
  response: AIResponse
): Promise<PersistResult<string>> {
  if (!threadId) return { ok: false, error: "No chat thread" }
  try {
    const service = createServiceClient() ?? (await createCookieAwareClient())
    const { error } = await (service).from("ai_chat_messages").insert({
      thread_id: threadId,
      sender_role: "assistant",
      content: response.intro ?? null,
      matches: response.matches?.length ? (response.matches as never) : null,
      follow_up_questions: response.follow_up_questions?.length ? response.follow_up_questions : null,
      suggestions: response.suggestions?.length ? response.suggestions : null,
    })
    if (error) return { ok: false, error: error.message ?? "Failed to save the AI response" }
    return { ok: true, data: threadId }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

export async function sendChatAI(
  message: string,
  history: ChatTurn[],
  image?: ChatImageInput
): Promise<AIResponse> {
  if (!message.trim() && !image) {
    throw new Error("Message is empty")
  }
  try {
    const result = await generateAIResponse(message, history, image)
    return result
  } catch (err) {
    const messageText = err instanceof Error ? err.message : "Something went wrong"
    return {
      intro: `I hit a small issue: ${messageText}. But you can still search the reports manually or try again in a moment.`,
      follow_up_questions: [
        "Try describing the item with more detail.",
        "Upload a photo to make it easier to match.",
      ],
      matches: [],
      intent: "general",
      suggestions: ["Try again", "Show recently found items."],
      extracted: {
        intent: "general",
        raw_summary: message.slice(0, 200),
        synonyms: [],
        contents: [],
        missing_fields: [],
      },
    }
  }
}
