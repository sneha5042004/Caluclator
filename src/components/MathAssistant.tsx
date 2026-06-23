import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Sparkles, Send, Brain, HelpCircle, BookOpen, Clock, Trash } from 'lucide-react';

interface Message {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
}

interface MathAssistantProps {
  currentExpression: string;
  currentResult: string;
}

export default function MathAssistant({ currentExpression, currentResult }: MathAssistantProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      sender: 'ai',
      text: `👋 **Welcome to your Casio AI Mathematics Companion!**

I am your server-side integrated Gemini AI Tutor. Here is what we can do together:
*   **Explain Screen**: Click the button below to get a detailed, step-by-step pedagogical walkthrough of your latest calculation.
*   **Solve Equations**: Ask me to solve algebra, trigonometry, or calculus problems (e.g., \`solve x^2 - 4x + 3 = 0\`).
*   **Formula guide**: Enquire about mathematical rules or how to use complex scientific calculator keys.

How can I help you learn today?`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const [inputMsg, setInputMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab ] = useState<'chat' | 'shortcuts'>('chat');

  const sendMessage = async (customText?: string, mode: 'solve' | 'explain' | 'tutor' = 'solve') => {
    const textToSend = customText || inputMsg;
    if (!textToSend.trim() && mode !== 'explain') return;

    if (mode !== 'explain') {
      setInputMsg('');
    }

    // Add user message if not explanation mode (since explanation is triggered by btn)
    const userMsgId = Date.now().toString();
    const newUserMsg: Message = {
      id: userMsgId,
      sender: 'user',
      text: mode === 'explain' 
        ? `Explain calculation: "${currentExpression} = ${currentResult}"` 
        : textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, newUserMsg]);
    setLoading(true);

    try {
      const response = await fetch('/api/gemini/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          expression: currentExpression,
          result: currentResult,
          query: textToSend,
          mode: mode,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to resolve explanation from server API.');
      }

      const data = await response.json();
      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        sender: 'ai',
        text: data.text || 'An error occurred generating response.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch (err: any) {
      console.error(err);
      const errorMsg: Message = {
        id: (Date.now() + 1).toString(),
        sender: 'ai',
        text: `⚠️ **API Error:** ${err.message || 'Unable to connect to AI server. Please make sure GEMINI_API_KEY is configured in Settings > Secrets.'}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([
      {
        id: 'welcome',
        sender: 'ai',
        text: `🧹 **Chat history cleared.** Ask me anything about algebra, trigonometry, or calculus!`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  const handleShortcutClick = (query: string, mode: 'solve' | 'explain' | 'tutor') => {
    sendMessage(query, mode);
    setActiveTab('chat');
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-[#161616] border border-slate-200 dark:border-white/10 rounded-3xl overflow-hidden shadow-sm hover:border-orange-500/20 dark:hover:border-white/10 transition-all duration-300 relative">
      {/* Header bar */}
      <div className="p-4 bg-slate-100 dark:bg-[#121212] border-b border-slate-200 dark:border-white/5 flex items-center justify-between text-slate-800 dark:text-zinc-100">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4.5 h-4.5 text-orange-500 animate-pulse" />
          <div>
            <h3 className="text-sm font-black tracking-wide uppercase font-display">Bento AI Math Companion</h3>
            <span className="text-[9px] text-orange-500 font-bold font-mono tracking-widest flex items-center gap-1">
              <span className="w-1 h-1 rounded-full bg-orange-500 animate-ping inline-block" /> GEMINI ENGINE ACTIVE
            </span>
          </div>
        </div>
        <button
          onClick={clearChat}
          className="p-1.5 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-105 transition"
          title="Clear session"
        >
          <Trash className="w-4 h-4" />
        </button>
      </div>

      {/* Mode navigation */}
      <div className="flex bg-slate-50 dark:bg-[#0c0c0c] border-b border-slate-200 dark:border-white/5 p-1 gap-1">
        <button
          onClick={() => setActiveTab('chat')}
          className={`flex-1 py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition-all ${
            activeTab === 'chat'
              ? 'bg-orange-500 text-black shadow-sm'
              : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-100 hover:bg-slate-200 dark:hover:bg-zinc-900/60'
          }`}
        >
          <Brain className="w-3.5 h-3.5 inline mr-1" /> Dynamic Solver
        </button>
        <button
          onClick={() => setActiveTab('shortcuts')}
          className={`flex-1 py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition-all ${
            activeTab === 'shortcuts'
              ? 'bg-orange-500 text-black shadow-sm'
              : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-100 hover:bg-slate-200 dark:hover:bg-zinc-900/60'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5 inline mr-1" /> Help & Guides
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {activeTab === 'chat' ? (
          <>
            {/* Context action (Explain Current calculation) */}
            <div className="p-3 bg-gradient-to-r from-blue-900/30 to-indigo-900/30 border border-blue-800/40 rounded-xl space-y-2">
              <span className="text-[10px] uppercase font-bold text-blue-400">Current display snapshot</span>
              <div className="p-1.5 bg-slate-950/80 rounded font-mono text-xs text-slate-300 border border-slate-800 flex justify-between">
                <span>{currentExpression || '0'}</span>
                <span className="text-emerald-400">= {currentResult || '0'}</span>
              </div>
              <button
                onClick={() => sendMessage('', 'explain')}
                disabled={loading || !currentExpression}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-800 disabled:text-slate-500 text-xs font-semibold py-2 px-3 rounded-lg text-white transition flex items-center justify-center gap-1.5 shadow-sm"
              >
                <Sparkles className="w-3.5 h-3.5" /> Explain Screen StepbyStep
              </button>
            </div>

            {/* Chats messages */}
            <div className="space-y-4 pt-2">
              {messages.map((m) => {
                const isAI = m.sender === 'ai';
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${isAI ? 'items-start' : 'items-end'}`}
                  >
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="text-[9px] font-semibold text-slate-500 font-mono">
                        {isAI ? 'AI MATHEMATICIAN' : 'YOU'}
                      </span>
                      <span className="text-[9px] text-slate-600 font-mono flex items-center gap-0.5">
                        <Clock className="w-2.5 h-2.5" /> {m.timestamp}
                      </span>
                    </div>

                    <div
                      className={`max-w-[85%] rounded-2xl p-3.5 text-sm leading-relaxed border ${
                        isAI
                          ? 'bg-slate-50 dark:bg-[#0c0c0c] text-slate-800 dark:text-zinc-200 border-slate-200 dark:border-white/5'
                          : 'bg-orange-500 text-black border-orange-400 font-bold'
                      }`}
                    >
                      {isAI ? (
                        <div className="markdown-body space-y-2 prose prose-slate dark:prose-invert max-w-none text-slate-700 dark:text-zinc-300">
                          <ReactMarkdown>{m.text}</ReactMarkdown>
                        </div>
                      ) : (
                        <span className="font-semibold">{m.text}</span>
                      )}
                    </div>
                  </div>
                );
              })}

              {loading && (
                <div className="flex flex-col items-start">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">AI Mathematician is formulated calculations...</span>
                  <div className="bg-slate-50 dark:bg-[#0c0c0c] border border-slate-250 dark:border-white/5 rounded-2xl p-4 flex items-center gap-3">
                    <div className="w-4 h-4 rounded-full border-2 border-orange-500 border-t-transparent animate-spin" />
                    <span className="text-xs text-slate-500 dark:text-zinc-400 font-bold font-mono">Synthesizing detailed tutoring explanation...</span>
                  </div>
                </div>
              )}
            </div>
          </>
        ) : (
          /* Study Shortcuts / Help Tab */
          <div className="space-y-4">
            <div className="text-xs text-slate-400 pb-2 border-b border-slate-800">
              Select one of the topics below to instantly prompt the AI mathematics companion for deep tutoring and step-by-step notes.
            </div>

            <div className="space-y-4.5">
              <div>
                <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 flex items-center gap-1">
                  <Brain className="w-3.5 h-3.5 text-indigo-400" /> Calculus & Analysis
                </h4>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    onClick={() => handleShortcutClick('Solve derivative of ln(x) * cos(x^2)', 'solve')}
                    className="p-2.5 text-left text-xs bg-slate-900 hover:bg-slate-800 rounded-lg border border-slate-800 text-slate-300 transition-colors"
                  >
                    📈 Product rule derivative of ln(x)*cos(x²)
                  </button>
                  <button
                    onClick={() => handleShortcutClick('Solve integral x * e^-x dx', 'solve')}
                    className="p-2.5 text-left text-xs bg-slate-900 hover:bg-slate-800 rounded-lg border border-slate-800 text-slate-300 transition-colors"
                  >
                    ∫ Integration by parts of x * e^(-x)
                  </button>
                </div>
              </div>

              <div>
                <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 flex items-center gap-1">
                  <HelpCircle className="w-3.5 h-3.5 text-purple-400" /> Trigonometry & Algebra
                </h4>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    onClick={() => handleShortcutClick('Explain the law of sines and cosines with formulas', 'tutor')}
                    className="p-2.5 text-left text-xs bg-slate-900 hover:bg-slate-800 rounded-lg border border-slate-800 text-slate-300 transition-colors"
                  >
                    📐 Trig Law of Sines & Cosines formulas
                  </button>
                  <button
                    onClick={() => handleShortcutClick('Solve algebraic equation: x^2 - 5x + 6 = 0', 'solve')}
                    className="p-2.5 text-left text-xs bg-slate-900 hover:bg-slate-800 rounded-lg border border-slate-800 text-slate-300 transition-colors"
                  >
                    🔣 Solve quadratic equation: x² - 5x + 6 = 0
                  </button>
                </div>
              </div>

              <div>
                <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Calculator Keys Explained
                </h4>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    onClick={() => handleShortcutClick('Explain what difference nCr (combination) and nPr (permutation) do inside statistics calculations with examples.', 'tutor')}
                    className="p-2.5 text-left text-xs bg-slate-900 hover:bg-slate-800 rounded-lg border border-slate-800 text-slate-300 transition-colors"
                  >
                    🔢 Difference between nCr and nPr
                  </button>
                  <button
                    onClick={() => handleShortcutClick('Explain how hyperbolic keys sinh, cosh, tanh work and their definition relative to natural exponent e.', 'tutor')}
                    className="p-2.5 text-left text-xs bg-slate-900 hover:bg-slate-800 rounded-lg border border-slate-800 text-slate-300 transition-colors"
                  >
                    🧪 Definition of sinh(), cosh(), and tanh()
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {activeTab === 'chat' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="p-3 bg-slate-100 dark:bg-[#121212] border-t border-slate-200 dark:border-white/5 flex gap-2"
        >
          <input
            type="text"
            value={inputMsg}
            onChange={(e) => setInputMsg(e.target.value)}
            placeholder="Type equations or math questions..."
            className="flex-1 bg-white dark:bg-[#0a0a0a] border border-slate-250 dark:border-white/15 rounded-xl px-3.5 py-2 text-sm text-slate-900 dark:text-zinc-100 placeholder-slate-400 dark:placeholder-zinc-600 focus:outline-none focus:ring-1 focus:ring-orange-500 outline-none transition"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !inputMsg.trim()}
            className="p-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 disabled:bg-slate-250 dark:disabled:bg-zinc-800 disabled:text-slate-400 dark:disabled:text-zinc-650 text-black transition flex items-center justify-center shrink-0 cursor-pointer shadow-xs active:scale-95"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      )}
    </div>
  );
}
