'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { 
  Bot, 
  Send, 
  Settings,
  Sparkles,
  TrendingUp,
  Receipt,
  PiggyBank,
  Target,
  RefreshCw,
  Trash2,
  AlertCircle,
  CheckCircle,
  Shield
} from 'lucide-react'
import { SectionLabel } from '@/components/shared'
import { getGreeting, generateId } from '@/lib/utils'
import { cn } from '@/lib/utils'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
  contextIncluded?: boolean
}

// Suggested prompts for quick actions
const SUGGESTED_PROMPTS = [
  {
    icon: <TrendingUp className="w-4 h-4" />,
    title: 'Portfolio Review',
    prompt: 'Review my current investment portfolio and suggest improvements for better diversification and returns.'
  },
  {
    icon: <Receipt className="w-4 h-4" />,
    title: 'Tax Planning',
    prompt: 'What tax optimization strategies can I use before the financial year ends? Include LTCG harvesting if applicable.'
  },
  {
    icon: <PiggyBank className="w-4 h-4" />,
    title: 'FD Analysis',
    prompt: 'Analyze my fixed deposits and suggest if I should renew, reinvest, or diversify when they mature.'
  },
  {
    icon: <Target className="w-4 h-4" />,
    title: 'Savings Strategy',
    prompt: 'Based on my income and expenses, suggest a savings strategy and investment allocation for the next year.'
  }
]

export default function AdvisorPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: `${getGreeting()}! I'm your AI financial advisor specialized in Indian personal finance.

I have access to your anonymized financial data and can help you with:
• **Investment Analysis** — Portfolio review and asset allocation
• **Tax Planning** — LTCG harvesting, regime comparison, 80C strategies
• **Banking** — FD optimization, idle cash management
• **Goal Planning** — Retirement, education, emergency fund

**Privacy First**: All your bank names, fund names, and stock symbols are anonymized before I see them. I only work with numbers, not identities.

How can I help you today?`,
      timestamp: new Date()
    }
  ])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [includeContext, setIncludeContext] = useState(true)
  const [aiMode, setAiMode] = useState<'basic' | 'intelligent'>('intelligent')
  const [sessionId] = useState(() => generateId())
  const [error, setError] = useState<string | null>(null)
  
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  // Send message to AI API
  const sendMessage = useCallback(async (messageText: string) => {
    if (!messageText.trim() || isLoading) return

    setError(null)
    const userMessage: Message = {
      id: generateId(),
      role: 'user',
      content: messageText.trim(),
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setIsLoading(true)

    try {
      const response = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: messageText.trim(),
          sessionId,
          includeContext,
          mode: aiMode
        })
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to get AI response')
      }

      const { data } = await response.json()
      
      const assistantMessage: Message = {
        id: generateId(),
        role: 'assistant',
        content: data.response,
        timestamp: new Date(data.timestamp),
        contextIncluded: data.contextIncluded
      }

      setMessages(prev => [...prev, assistantMessage])
    } catch (err) {
      console.error('AI chat error:', err)
      setError(err instanceof Error ? err.message : 'Failed to get AI response')
      
      // Add error message
      const errorMessage: Message = {
        id: generateId(),
        role: 'assistant',
        content: `⚠️ **Error**: ${err instanceof Error ? err.message : 'Failed to get AI response'}\n\nPlease try again or check your connection.`,
        timestamp: new Date()
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }, [isLoading, sessionId, includeContext, aiMode])

  const handleSend = () => {
    if (input.trim()) {
      sendMessage(input)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handlePromptClick = (prompt: string) => {
    setInput(prompt)
    inputRef.current?.focus()
  }

  const clearConversation = async () => {
    try {
      await fetch(`/api/ai?sessionId=${sessionId}`, { method: 'DELETE' })
      setMessages([
        {
          id: generateId(),
          role: 'assistant',
          content: `${getGreeting()}! Conversation cleared. How can I help you with your finances?`,
          timestamp: new Date()
        }
      ])
    } catch (err) {
      console.error('Failed to clear conversation:', err)
    }
  }

  // Format message content with markdown-like styling
  const formatContent = (content: string) => {
    return content
      .split('\n')
      .map((line, index) => {
        // Bold text
        line = line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        
        // Headers
        if (line.startsWith('## ')) {
          return <h3 key={index} className="text-base font-bold text-[var(--text)] mt-3 mb-1" dangerouslySetInnerHTML={{ __html: line.slice(3) }} />
        }
        if (line.startsWith('### ')) {
          return <h4 key={index} className="text-sm font-bold text-[var(--text)] mt-2 mb-1" dangerouslySetInnerHTML={{ __html: line.slice(4) }} />
        }
        
        // Bullet points
        if (line.startsWith('• ') || line.startsWith('- ')) {
          return <li key={index} className="ml-4 text-sm" dangerouslySetInnerHTML={{ __html: line.slice(2) }} />
        }
        
        // Numbered lists
        if (/^\d+\.\s/.test(line)) {
          return <li key={index} className="ml-4 text-sm list-decimal" dangerouslySetInnerHTML={{ __html: line.replace(/^\d+\.\s/, '') }} />
        }
        
        // Empty lines
        if (!line.trim()) {
          return <br key={index} />
        }
        
        // Regular text
        return <p key={index} className="text-sm" dangerouslySetInnerHTML={{ __html: line }} />
      })
  }

  return (
    <div className="p-4 lg:p-6 h-[calc(100vh-2rem)] flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--gold)] to-[var(--gold-dim)] flex items-center justify-center">
            <Bot className="w-5 h-5 text-black" />
          </div>
          <div>
            <h1 className="text-2xl font-playfair font-bold text-[var(--text)]">AI Advisor</h1>
            <div className="flex items-center gap-2 text-sm text-[var(--text2)]">
              <Shield className="w-3 h-3 text-[var(--green)]" />
              <span>Privacy-First · {aiMode === 'intelligent' ? '🧠 Intelligent' : '⚡ Basic'} Mode</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={clearConversation}
            className="btn-ghost flex items-center gap-2 text-xs"
            title="Clear conversation"
          >
            <Trash2 className="w-4 h-4" />
            Clear
          </button>
          <button
            onClick={() => setShowSettings(!showSettings)}
            className={cn(
              'btn-ghost flex items-center gap-2',
              showSettings && 'border-[var(--gold)] text-[var(--gold)]'
            )}
          >
            <Settings className="w-4 h-4" />
            Settings
          </button>
        </div>
      </div>

      {/* Settings Panel */}
      {showSettings && (
        <div className="card p-4 mb-4 animate-in fade-in slide-in-from-top-2 duration-200">
          <SectionLabel>AI Settings</SectionLabel>
          <div className="mt-3 space-y-4">
            {/* AI Mode Toggle */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-[var(--text)]">Analysis Mode</p>
                <p className="text-xs text-[var(--text3)]">Intelligent mode uses specialized skills for detailed advice</p>
              </div>
              <div className="flex gap-1">
                <button
                  onClick={() => setAiMode('basic')}
                  className={cn(
                    'px-3 py-1.5 text-xs font-medium rounded-l-lg border transition-colors',
                    aiMode === 'basic'
                      ? 'bg-[var(--gold)] text-black border-[var(--gold)]'
                      : 'bg-[var(--surface2)] text-[var(--text2)] border-[var(--border)] hover:border-[var(--border2)]'
                  )}
                >
                  ⚡ Basic
                </button>
                <button
                  onClick={() => setAiMode('intelligent')}
                  className={cn(
                    'px-3 py-1.5 text-xs font-medium rounded-r-lg border transition-colors',
                    aiMode === 'intelligent'
                      ? 'bg-[var(--gold)] text-black border-[var(--gold)]'
                      : 'bg-[var(--surface2)] text-[var(--text2)] border-[var(--border)] hover:border-[var(--border2)]'
                  )}
                >
                  🧠 Intelligent
                </button>
              </div>
            </div>

            {/* Context Toggle */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-[var(--text)]">Include Financial Context</p>
                <p className="text-xs text-[var(--text3)]">Share your anonymized financial data for personalized advice</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeContext}
                  onChange={(e) => setIncludeContext(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-[var(--surface3)] rounded-full peer peer-checked:bg-[var(--gold)] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full"></div>
              </label>
            </div>
            
            <div className="p-3 rounded-lg bg-[var(--surface2)] border border-[var(--border)]">
              <div className="flex items-center gap-2 mb-2">
                <Shield className="w-4 h-4 text-[var(--green)]" />
                <span className="text-sm font-medium text-[var(--text)]">Privacy Protection</span>
              </div>
              <p className="text-xs text-[var(--text2)]">
                Your data is anonymized before reaching the AI. Bank names become "Bank_A", funds become "Fund_1", 
                and stocks become "Stock_1". The AI only sees numbers, not your personal identifiers.
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-[var(--red)]" />
                  <span className="text-sm text-[var(--red)]">{error}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Chat Area */}
      <div className="flex-1 flex gap-4 min-h-0">
        {/* Messages */}
        <div className="flex-1 card p-4 flex flex-col">
          <div className="flex-1 overflow-y-auto space-y-4 pr-2" style={{ maxHeight: 'calc(100vh - 280px)' }}>
            {messages.map((message) => (
              <div
                key={message.id}
                className={cn(
                  'flex gap-3',
                  message.role === 'user' && 'flex-row-reverse'
                )}
              >
                <div
                  className={cn(
                    'w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0',
                    message.role === 'assistant'
                      ? 'bg-gradient-to-br from-[var(--gold)] to-[var(--gold-dim)]'
                      : 'bg-[var(--surface2)]'
                  )}
                >
                  {message.role === 'assistant' ? (
                    <Bot className="w-4 h-4 text-black" />
                  ) : (
                    <span className="text-sm">👤</span>
                  )}
                </div>
                <div
                  className={cn(
                    'max-w-[80%] p-4 rounded-xl',
                    message.role === 'assistant'
                      ? 'bg-[var(--surface2)]'
                      : 'bg-[var(--gold)] text-black'
                  )}
                >
                  <div className={cn(
                    'text-sm space-y-1',
                    message.role === 'user' ? 'whitespace-pre-wrap' : ''
                  )}>
                    {message.role === 'assistant' ? formatContent(message.content) : message.content}
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <p
                      className={cn(
                        'text-[10px]',
                        message.role === 'assistant' ? 'text-[var(--text3)]' : 'text-black/60'
                      )}
                    >
                      {message.timestamp.toLocaleTimeString('en-US', {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                    {message.contextIncluded && (
                      <span className="flex items-center gap-1 text-[10px] text-[var(--green)]">
                        <CheckCircle className="w-3 h-3" />
                        Context included
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
            
            {isLoading && (
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[var(--gold)] to-[var(--gold-dim)] flex items-center justify-center">
                  <Bot className="w-4 h-4 text-black" />
                </div>
                <div className="bg-[var(--surface2)] p-4 rounded-xl">
                  <div className="flex items-center gap-2">
                    <RefreshCw className="w-4 h-4 animate-spin text-[var(--gold)]" />
                    <span className="text-sm text-[var(--text2)]">
                      {includeContext ? 'Analyzing your finances...' : 'Thinking...'}
                    </span>
                  </div>
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div className="mt-4 flex gap-2">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={includeContext ? "Ask about investments, taxes, savings... (your data will be included)" : "Ask about investments, taxes, savings..."}
              className="input-dark flex-1"
              disabled={isLoading}
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || isLoading}
              className="btn-gold flex items-center gap-2 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              Send
            </button>
          </div>
        </div>

        {/* Suggested Prompts */}
        <div className="hidden lg:block w-72 space-y-3">
          <SectionLabel>Quick Actions</SectionLabel>
          <div className="space-y-2">
            {SUGGESTED_PROMPTS.map((item, idx) => (
              <button
                key={idx}
                onClick={() => handlePromptClick(item.prompt)}
                className="card p-3 w-full text-left hover:border-[var(--gold)] transition-colors group"
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[var(--gold)] group-hover:scale-110 transition-transform">{item.icon}</span>
                  <span className="text-sm font-medium text-[var(--text)]">{item.title}</span>
                </div>
                <p className="text-xs text-[var(--text3)] line-clamp-2">{item.prompt}</p>
              </button>
            ))}
          </div>

          {/* AI Capabilities */}
          <div className="card p-3 mt-4">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="w-4 h-4 text-[var(--gold)]" />
              <span className="text-sm font-medium text-[var(--text)]">AI Capabilities</span>
            </div>
            <ul className="space-y-2 text-xs text-[var(--text2)]">
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--green)]" />
                Portfolio analysis & rebalancing
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--green)]" />
                LTCG/STCG tax optimization
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--green)]" />
                FD maturity planning
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--green)]" />
                Goal-based financial planning
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--amber)]" />
                Tax regime comparison
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--amber)]" />
                SIP/STP strategy advice
              </li>
            </ul>
          </div>

          {/* Privacy Notice */}
          <div className="p-3 rounded-lg bg-[var(--surface2)]/50 border border-[var(--border)]">
            <div className="flex items-center gap-2 mb-1">
              <Shield className="w-3 h-3 text-[var(--green)]" />
              <span className="text-xs font-medium text-[var(--text2)]">Privacy First</span>
            </div>
            <p className="text-[10px] text-[var(--text3)]">
              All personal identifiers are anonymized before AI processing
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
