
'use client';

import React, { useRef, useEffect } from 'react';
import { useWorldState } from '@/stores/useWorldState';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Bot, ChevronDown, CornerDownLeft, MessageSquare, User, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

export const CommanderChat: React.FC = () => {
  const {
    isChatOpen,
    toggleChat,
    chatMessages,
    chatInput,
    setChatInput,
    sendChatMessage,
    isChatProcessing,
  } = useWorldState();
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Scroll to the bottom of the chat messages when a new message is added
    if (scrollAreaRef.current) {
        const viewport = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
        if (viewport) {
            viewport.scrollTop = viewport.scrollHeight;
        }
    }
  }, [chatMessages]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendChatMessage();
    }
  };

  return (
    <>
      <AnimatePresence>
        {isChatOpen && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="fixed bottom-4 right-4 z-50 w-[440px]"
          >
            <Card className="flex flex-col h-[600px] bg-black/50 backdrop-blur-xl border-white/20 text-white shadow-2xl">
              <div className="flex items-center justify-between p-4 border-b border-white/10">
                <h3 className="font-semibold flex items-center gap-2">
                  <Bot className="w-5 h-5" />
                  Commander
                </h3>
                <Button variant="ghost" size="icon" onClick={toggleChat} className="h-8 w-8 hover:bg-white/10">
                  <ChevronDown className="w-5 h-5" />
                </Button>
              </div>

              <ScrollArea className="flex-1" ref={scrollAreaRef}>
                <div className="p-4 space-y-6">
                  {chatMessages.map(message => (
                    <div key={message.id} className={`flex items-start gap-3 ${message.role === 'user' ? 'justify-end' : ''}`}>
                       {message.role === 'model' && (
                         <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center shrink-0">
                           <Bot className="w-5 h-5 text-primary-foreground" />
                         </div>
                       )}
                       <div className={`p-3 rounded-lg max-w-sm ${message.role === 'model' ? 'bg-white/10' : 'bg-primary/80'}`}>
                         <p className="text-sm">{message.text}</p>
                       </div>
                        {message.role === 'user' && (
                            <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center shrink-0">
                                <User className="w-5 h-5 text-secondary-foreground" />
                            </div>
                        )}
                    </div>
                  ))}
                   {isChatProcessing && (
                        <div className="flex items-start gap-3">
                            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center shrink-0">
                                <Bot className="w-5 h-5 text-primary-foreground animate-pulse" />
                            </div>
                            <div className="p-3 rounded-lg bg-white/10">
                                <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 bg-white rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                                    <div className="w-2 h-2 bg-white rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                                    <div className="w-2 h-2 bg-white rounded-full animate-bounce"></div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
              </ScrollArea>

              <div className="p-4 border-t border-white/10">
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        sendChatMessage();
                    }}
                    className="relative"
                >
                  <Textarea
                    placeholder="e.g., 'Make all the spheres red'"
                    className="bg-white/5 border-white/20 pr-20 text-sm"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    rows={1}
                  />
                  <Button
                    type="submit"
                    size="sm"
                    className="absolute right-2 top-1/2 -translate-y-1/2"
                    disabled={isChatProcessing || !chatInput.trim()}
                  >
                    Submit Prompt
                    <CornerDownLeft className="w-4 h-4 ml-2" />
                  </Button>
                </form>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {!isChatOpen && (
        <Button
          onClick={toggleChat}
          size="lg"
          className="fixed bottom-4 right-4 z-50 rounded-full shadow-lg"
        >
          <MessageSquare className="w-6 h-6 mr-2" />
          Talk to AI
        </Button>
      )}
    </>
  );
};
