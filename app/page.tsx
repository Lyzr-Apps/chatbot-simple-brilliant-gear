'use client'

import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { Send, Plus, MessageCircle } from 'lucide-react'

// Types for agent response
interface ChatAgentResult {
  message: string
  context_maintained: boolean
  clarifying_questions: string[]
}

interface ChatAgentResponse {
  status: 'success' | 'error'
  result: ChatAgentResult
  metadata: {
    agent_name: string
    timestamp: string
  }
}

interface Message {
  id: string
  type: 'user' | 'assistant'
  content: string
  timestamp: Date
}

// Suggested starter questions
const STARTER_QUESTIONS = [
  'What is artificial intelligence?',
  'How can I improve my productivity?',
  'Tell me an interesting fact',
  'What are the best practices for remote work?'
]

// Agent ID constant
const AGENT_ID = '694422d34fdf6ed46926f47a'

// Typing indicator component
function TypingIndicator() {
  return (
    <div className="flex items-center gap-2">
      <div className="flex gap-1">
        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
      </div>
    </div>
  )
}

// Message bubble component
function MessageBubble({ message }: { message: Message }) {
  const isUser = message.type === 'user'

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}>
      <div
        className={`max-w-xs lg:max-w-md px-4 py-3 rounded-lg ${
          isUser
            ? 'bg-blue-500 text-white rounded-br-none'
            : 'bg-gray-100 text-gray-900 rounded-bl-none'
        }`}
      >
        <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>
        <p className={`text-xs mt-2 ${isUser ? 'text-blue-100' : 'text-gray-500'}`}>
          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </p>
      </div>
    </div>
  )
}

// Chat input component
function ChatInput({ onSend, isLoading }: { onSend: (message: string) => void; isLoading: boolean }) {
  const [input, setInput] = useState('')
  const maxChars = 500

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (input.trim() && !isLoading) {
      onSend(input)
      setInput('')
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit(e)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2 items-end">
      <div className="flex-1">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value.slice(0, maxChars))}
          onKeyDown={handleKeyDown}
          placeholder="Type your message..."
          disabled={isLoading}
          className="resize-none"
        />
        <p className="text-xs text-gray-500 mt-1">
          {input.length} / {maxChars}
        </p>
      </div>
      <Button
        type="submit"
        disabled={!input.trim() || isLoading}
        className="bg-blue-500 hover:bg-blue-600 text-white px-4 h-10"
      >
        <Send size={18} />
      </Button>
    </form>
  )
}

// Empty state with starter questions
function EmptyState({ onSelectQuestion }: { onSelectQuestion: (question: string) => void }) {
  return (
    <div className="flex flex-col items-center justify-center h-full py-12 text-center">
      <div className="mb-6">
        <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <MessageCircle size={32} className="text-blue-500" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Welcome to Chat App</h2>
        <p className="text-gray-600">Start a conversation by selecting a question below or typing your own</p>
      </div>

      <div className="space-y-3 w-full max-w-sm">
        {STARTER_QUESTIONS.map((question, index) => (
          <button
            key={index}
            onClick={() => onSelectQuestion(question)}
            className="w-full text-left p-3 border border-gray-200 rounded-lg hover:bg-blue-50 hover:border-blue-300 transition-colors text-sm text-gray-700 font-medium"
          >
            {question}
          </button>
        ))}
      </div>
    </div>
  )
}

// Main chat container component
function ChatContainer() {
  const [messages, setMessages] = useState<Message[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const scrollAreaRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollElement = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]')
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight
      }
    }
  }, [messages, isLoading])

  const handleSendMessage = async (userMessage: string) => {
    // Add user message
    const userMsg: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: userMessage,
      timestamp: new Date()
    }

    setMessages((prev) => [...prev, userMsg])
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMessage,
          agent_id: AGENT_ID
        })
      })

      const data = await response.json()

      if (data.success && data.response) {
        const agentResponse = data.response as ChatAgentResponse
        const assistantMsg: Message = {
          id: (Date.now() + 1).toString(),
          type: 'assistant',
          content: agentResponse.result.message,
          timestamp: new Date()
        }
        setMessages((prev) => [...prev, assistantMsg])
      } else {
        setError('Failed to get a response. Please try again.')
      }
    } catch (err) {
      setError('An error occurred. Please try again.')
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleNewChat = () => {
    setMessages([])
    setError(null)
  }

  return (
    <div className="flex flex-col h-screen bg-white">
      {/* Header */}
      <div className="border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
            <MessageCircle size={24} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Chat App</h1>
        </div>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" className="gap-2">
              <Plus size={18} />
              New Chat
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogTitle>Clear Chat History?</AlertDialogTitle>
            <AlertDialogDescription>
              This will clear all messages from the current conversation. This action cannot be undone.
            </AlertDialogDescription>
            <div className="flex gap-2 justify-end">
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleNewChat} className="bg-blue-500 hover:bg-blue-600">
                Clear Chat
              </AlertDialogAction>
            </div>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-hidden">
        <ScrollArea className="h-full w-full px-6 py-4" ref={scrollAreaRef}>
          {messages.length === 0 ? (
            <EmptyState onSelectQuestion={handleSendMessage} />
          ) : (
            <div className="space-y-2 pr-4">
              {messages.map((message) => (
                <MessageBubble key={message.id} message={message} />
              ))}
              {isLoading && (
                <div className="flex justify-start mb-4">
                  <div className="bg-gray-100 text-gray-900 rounded-lg rounded-bl-none px-4 py-3">
                    <TypingIndicator />
                  </div>
                </div>
              )}
            </div>
          )}
        </ScrollArea>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mx-6 mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Input Area */}
      <div className="border-t border-gray-200 px-6 py-4">
        <ChatInput onSend={handleSendMessage} isLoading={isLoading} />
      </div>
    </div>
  )
}

// Main page component
export default function HomePage() {
  return <ChatContainer />
}
