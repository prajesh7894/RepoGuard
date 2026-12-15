import { useState, useRef, useEffect } from 'react';
import { X, Send, Bot, User, Sparkles } from 'lucide-react';
import TypewriterText from './TypewriterText';

export default function AiAssistantDrawer({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; text: string }[]>([
    { role: 'assistant', text: 'Hello! I am your RepoGuard AI Security Assistant. How can I help you secure your codebase today?' }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSend = async () => {
    if (!input.trim() || isTyping) return;

    const userMessage = input;
    const historySnapshot = [...messages];
    setMessages(prev => [...prev, { role: 'user', text: userMessage }]);
    setInput('');
    setIsTyping(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMessage,
          history: historySnapshot
        })
      });

      if (!response.ok) throw new Error('API error');

      const data = await response.json();
      setMessages(prev => [...prev, { role: 'assistant', text: data.response }]);
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, { role: 'assistant', text: 'Sorry, I encountered an error reaching the AI engine. Please try again.' }]);
    } finally {
      setIsTyping(false);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 bg-background/50 z-[100] backdrop-blur-sm transition-opacity" onClick={onClose} />

      <div className="fixed top-0 right-0 h-full w-full sm:w-[400px] max-w-[100vw] bg-surface-container-highest border-l border-outline-variant/30 shadow-2xl z-[101] flex flex-col animate-view-in">
        <div className="flex items-center justify-between p-3.5 sm:p-4 border-b border-outline-variant/30 bg-surface/50 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-primary-container/20 flex items-center justify-center text-primary">
              <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
            <h2 className="font-title-md text-sm sm:text-base font-semibold text-on-surface">Security Assistant</h2>
          </div>
          <button onClick={onClose} className="p-1.5 sm:p-2 rounded-full text-on-surface-variant hover:bg-surface-variant hover:text-on-surface transition-colors cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 flex flex-col gap-3 sm:gap-4">
          {messages.map((msg, idx) => {
            const isLatestAssistant = idx === messages.length - 1 && msg.role === 'assistant';
            return (
              <div key={idx} className={`flex gap-2.5 sm:gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center shrink-0 ${msg.role === 'user' ? 'bg-primary text-on-primary shadow-[0_0_10px_rgba(37,99,235,0.4)]' : 'bg-surface-variant text-primary'}`}>
                  {msg.role === 'user' ? <User className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Bot className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
                </div>
                <div className={`p-3 rounded-2xl max-w-[84%] sm:max-w-[80%] text-xs sm:text-sm whitespace-pre-wrap ${msg.role === 'user' ? 'bg-primary text-on-primary rounded-tr-sm shadow-[0_4px_15px_rgba(37,99,235,0.2)]' : 'bg-surface-variant text-on-surface rounded-tl-sm border border-outline-variant/30 leading-relaxed'}`}>
                  {isLatestAssistant && idx !== 0 ? (
                    <TypewriterText text={msg.text} delay={8} />
                  ) : (
                    msg.text
                  )}
                </div>
              </div>
            );
          })}
          {isTyping && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-surface-variant text-primary">
                <Bot size={16} />
              </div>
              <div className="p-3 rounded-2xl max-w-[80%] text-sm bg-surface-variant text-on-surface rounded-tl-sm flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-on-surface-variant animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-on-surface-variant animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-on-surface-variant animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="p-3 sm:p-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-outline-variant/30 bg-surface/50 backdrop-blur-md">
          <div className="relative flex items-center">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Ask about a vulnerability..."
              className="w-full bg-surface-container-lowest border border-outline-variant/30 rounded-full pl-4 pr-11 py-2.5 sm:py-3 text-xs sm:text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary text-on-surface"
              disabled={isTyping}
            />
            <button onClick={handleSend} disabled={isTyping || !input.trim()} className="absolute right-1.5 sm:right-2 p-2 rounded-full bg-primary-container text-white shadow-[0_0_10px_rgba(37,99,235,0.4)] hover:shadow-[0_0_15px_rgba(37,99,235,0.6)] transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">
              <Send className={`w-4 h-4 sm:w-[18px] sm:h-[18px] ${isTyping ? "opacity-50" : ""}`} />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
