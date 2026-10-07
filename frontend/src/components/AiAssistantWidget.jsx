import React, { useState, useRef, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Bot, Sparkles, X, Send, User, ChevronRight } from "lucide-react"
import api from "../services/api"

const SUGGESTED_PROMPTS = [
  "How do Honeypot traps work in SentinelAPI?",
  "How do I adjust token rate limits for a client?",
  "Explain what triggers an AI Incident Investigation",
  "How do endpoint costs work in rule policies?"
]

function renderMarkdownText(text, isUser) {
  if (!text) return null
  const lines = text.split("\n")
  return lines.map((line, idx) => {
    if (line.startsWith("### ")) {
      return (
        <h4 key={idx} className={`text-sm font-semibold mt-2 mb-1 ${isUser ? "text-[#F2E6C9]" : "text-[#A85B18]"}`}>
          {line.replace("### ", "")}
        </h4>
      )
    }
    if (line.startsWith("- ") || line.startsWith("* ")) {
      const content = line.substring(2)
      return (
        <li key={idx} className={`ml-4 list-disc text-xs my-0.5 ${isUser ? "text-[#FFFFFF]" : "text-[#1A1A1A]"}`}>
          {formatBoldText(content, isUser)}
        </li>
      )
    }
    if (line.trim() === "") {
      return <div key={idx} className="h-1.5" />
    }
    return (
      <p key={idx} className={`text-xs my-1 leading-relaxed ${isUser ? "text-[#FFFFFF]" : "text-[#1A1A1A]"}`}>
        {formatBoldText(line, isUser)}
      </p>
    )
  })
}

function formatBoldText(str, isUser) {
  const parts = str.split(/(\*\*.*?\*\*|`.*?`)/g)
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={i} className={`font-semibold ${isUser ? "text-[#FFFFFF]" : "text-[#3D1F0B]"}`}>{part.slice(2, -2)}</strong>
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={i} className={`px-1 py-0.5 text-[11px] font-mono rounded border ${
          isUser ? "bg-[#3D1F0B] text-[#F2E6C9] border-[#522D16]" : "bg-[#F5ECD7] text-[#A85B18] border-[#E4D5B7]"
        }`}>
          {part.slice(1, -1)}
        </code>
      )
    }
    return part
  })
}

export default function AiAssistantWidget() {
  const [isOpen, setIsOpen] = useState(false)
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: "Hello! I am your **SentinelAPI Security Assistant** powered by Gemini. Ask me anything about rate limits, threat rules, honeypots, or managing API security!"
    }
  ])

  const chatBottomRef = useRef(null)

  useEffect(() => {
    if (isOpen) {
      chatBottomRef.current?.scrollIntoView({ behavior: "smooth" })
    }
  }, [messages, isOpen, loading])

  const handleSend = async (textToSend) => {
    const query = (textToSend || input).trim()
    if (!query || loading) return

    const userMessage = { role: "user", content: query }
    const updatedHistory = [...messages, userMessage]
    setMessages(updatedHistory)
    setInput("")
    setLoading(true)

    try {
      const formattedHistory = updatedHistory.slice(-6).map(m => ({
        role: m.role,
        content: m.content
      }))
      const res = await api.post("/api/assistant/chat", {
        message: query,
        history: formattedHistory
      })

      const answer = res.data?.answer || "I received no response from the security engine."
      setMessages(prev => [...prev, { role: "assistant", content: answer }])
    } catch (err) {
      console.error("AI Assistant Chat Error:", err)
      setMessages(prev => [
        ...prev,
        {
          role: "assistant",
          content: "Sorry, I ran into an issue reaching the assistant backend. Please try again in a moment."
        }
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="w-80 sm:w-96 h-[520px] bg-[#3D1F0B] border border-[#522D16] rounded-2xl shadow-2xl backdrop-blur-xl flex flex-col overflow-hidden mb-4 text-[#FFFFFF]"
          >
            {/* Header - Deep Cocoa (#3D1F0B) */}
            <div className="px-4 py-3 bg.gradient-to-r from-[#3D1F0B] via-[#2D1607] to-[#3D1F0B] border-b border-[#522D16] flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <div className="p-1.5 rounded-lg bg-[#A85B18] text-[#FFFFFF]">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-[#FFFFFF] tracking-wide flex items-center gap-1.5">
                    Sentinel AI Assistant
                    <span className="text-[10px] font-semibold px-2 py-0.5 bg-[#D98324] text-[#1A1A1A] rounded-full">
                      Gemini 3.6
                    </span>
                  </h3>
                  <p className="text-[10px] text-[#E6D6B8]">Security Co-Pilot & Docs Knowledge</p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg text-[#E6D6B8] hover:text-[#FFFFFF] hover:bg-[#522D16] transition-colors"
                title="Close chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Chat Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#2D1607] scrollbar-thin scrollbar-thumb-[#522D16]">
              {messages.map((msg, idx) => {
                const isUser = msg.role === "user"
                return (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.15 }}
                    className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                  >
                    <div className={`flex items-start space-x-2 max-w-[85%] ${isUser ? "flex-row-reverse space-x-reverse" : ""}`}>
                      <div className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${
                        isUser
                          ? "bg-[#A85B18] text-[#FFFFFF]"
                          : "bg-[#D98324] text-[#1A1A1A]"
                      }`}>
                        {isUser ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                      </div>

                      <div className={`p-3.5 rounded-2xl border shadow-sm ${
                        isUser
                          ? "bg-[#A85B18] border-[#A85B18] text-[#FFFFFF] rounded-tr-none"
                          : "bg-[#F2E6C9] border-[#E4D5B7] text-[#1A1A1A] rounded-tl-none"
                      }`}>
                        {renderMarkdownText(msg.content, isUser)}
                      </div>
                    </div>
                  </motion.div>
                )
              })}

              {loading && (
                <div className="flex justify-start items-center space-x-2">
                  <div className="p-1.5 rounded-lg bg-[#D98324] text-[#1A1A1A]">
                    <Bot className="w-3.5 h-3.5" />
                  </div>
                  <div className="p-3.5 bg-[#F2E6C9] border border-[#E4D5B7] rounded-2xl rounded-tl-none flex items-center space-x-1.5">
                    <motion.div
                      className="w-1.5 h-1.5 rounded-full bg-[#A85B18]"
                      animate={{ scale: [1, 1.4, 1], opacity: [0.5, 1, 0.5] }}
                      transition={{ duration: 0.8, repeat: Infinity, repeatDelay: 0 }}
                    />
                    <motion.div
                      className="w-1.5 h-1.5 rounded-full bg-[#A85B18]"
                      animate={{ scale: [1, 1.4, 1], opacity: [0.5, 1, 0.5] }}
                      transition={{ duration: 0.8, repeat: Infinity, delay: 0.2 }}
                    />
                    <motion.div
                      className="w-1.5 h-1.5 rounded-full bg-[#A85B18]"
                      animate={{ scale: [1, 1.4, 1], opacity: [0.5, 1, 0.5] }}
                      transition={{ duration: 0.8, repeat: Infinity, delay: 0.4 }}
                    />
                  </div>
                </div>
              )}
              <div ref={chatBottomRef} />
            </div>

            {/* Quick Prompt Chips - Warm Cream (#F2E6C9) with Dark Text (#1A1A1A) */}
            {messages.length < 5 && !loading && (
              <div className="px-3 py-2.5 bg-[#3D1F0B] border-t border-[#522D16] flex flex-wrap gap-1.5">
                {SUGGESTED_PROMPTS.map((prompt, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSend(prompt)}
                    className="text-[10px] font-medium px-2.5 py-1 bg-[#F2E6C9] hover:bg-[#F5ECD7] border border-[#E4D5B7] text-[#1A1A1A] rounded-lg transition-all text-left flex items-center gap-1 group"
                  >
                    <span>{prompt}</span>
                    <ChevronRight className="w-2.5 h-2.5 text-[#A85B18] opacity-60 group-hover:opacity-100 transition-opacity" />
                  </button>
                ))}
              </div>
            )}

            {/* Input Box */}
            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleSend()
              }}
              className="p-3 bg-[#3D1F0B] border-t border-[#522D16] flex items-center space-x-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about rate limits, rules, threats..."
                className="flex-1 bg-[#2D1607] border border-[#522D16] focus:border-[#A85B18] focus:outline-none text-xs text-[#FFFFFF] placeholder-[#E6D6B8]/60 px-3.5 py-2 rounded-xl transition-colors"
                disabled={loading}
              />
              <button
                type="submit"
                disabled={!input.trim() || loading}
                className="p-2.5 bg-[#A85B18] hover:bg-[#8F4C13] disabled:opacity-50 text-[#FFFFFF] rounded-xl font-medium transition-all shadow-md flex items-center justify-center shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Launcher Button - Burnt Caramel (#A85B18) with White Icon */}
      <motion.button
        id="tour-ai-assistant"
        onClick={() => setIsOpen(!isOpen)}
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        className="relative group p-3.5 bg-[#A85B18] hover:bg-[#8F4C13] text-[#FFFFFF] rounded-full shadow-lg shadow-[#3D1F0B]/30 border border-[#D98324]/40 flex items-center justify-center font-medium transition-all"
      >
        <span className="absolute -top-1 -right-1 flex h-3 w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#D98324] opacity-75"></span>
          <span className="relative inline-flex rounded-full h-3 w-3 bg-[#D98324]"></span>
        </span>
        <Sparkles className="w-5 h-5 text-[#FFFFFF]" />
      </motion.button>
    </div>
  )
}
