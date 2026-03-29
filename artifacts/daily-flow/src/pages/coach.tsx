import { useState, useRef, useEffect } from "react";
import { useGetCoachHistory } from "@workspace/api-client-react";
import { useChatStream } from "@/hooks/use-chat-stream";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, Sparkles, Bot } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

export default function Coach() {
  const { data: history, isLoading } = useGetCoachHistory();
  const { sendMessage, isStreaming, streamingMessage } = useChatStream();
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const allMessages = [...(history || [])];
  
  if (isStreaming && streamingMessage) {
    allMessages.push({
      id: "streaming",
      role: "assistant",
      content: streamingMessage,
      createdAt: new Date().toISOString()
    });
  }

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [allMessages.length, streamingMessage]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isStreaming) return;
    sendMessage(input.trim());
    setInput("");
  };

  return (
    <div className="h-[calc(100vh-100px)] md:h-[calc(100vh-64px)] flex flex-col">
      <div className="mb-6 shrink-0">
        <div className="flex items-center gap-3 mb-2">
          <div className="bg-primary/20 p-2 rounded-xl text-primary">
            <Sparkles className="w-6 h-6" />
          </div>
          <h1 className="text-3xl font-display font-bold text-foreground">AI Coach</h1>
        </div>
        <p className="text-muted-foreground">Ask questions, get insights on your data, and stay motivated.</p>
      </div>

      <Card className="flex-1 flex flex-col overflow-hidden border-border/50 rounded-2xl shadow-lg shadow-black/5 bg-background/50 backdrop-blur-sm">
        <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 scrollbar-thin">
          
          <div className="flex gap-4 max-w-[85%]">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground shrink-0 mt-1">
              <Bot className="w-5 h-5" />
            </div>
            <div className="bg-card border border-border shadow-sm p-4 rounded-2xl rounded-tl-sm text-foreground">
              Hello! I'm your AI habit coach. Ask me anything about your progress, how to build better routines, or tips for staying consistent!
            </div>
          </div>

          {isLoading ? (
            <div className="flex items-center gap-2 text-muted-foreground p-4">
              <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '0ms' }} />
              <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '150ms' }} />
              <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          ) : (
            <AnimatePresence initial={false}>
              {allMessages.map((msg, i) => {
                const isUser = msg.role === "user";
                return (
                  <motion.div 
                    key={msg.id || i}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn("flex gap-4 max-w-[85%]", isUser ? "ml-auto flex-row-reverse" : "")}
                  >
                    {!isUser && (
                      <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground shrink-0 mt-1 shadow-sm">
                        <Bot className="w-5 h-5" />
                      </div>
                    )}
                    <div className={cn(
                      "p-4 shadow-sm",
                      isUser 
                        ? "bg-primary text-primary-foreground rounded-2xl rounded-tr-sm" 
                        : "bg-card border border-border text-foreground rounded-2xl rounded-tl-sm"
                    )}>
                      {msg.content.split('\n').map((line, j) => (
                        <p key={j} className={j > 0 ? "mt-2" : ""}>{line}</p>
                      ))}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="p-4 bg-background border-t border-border shrink-0">
          <form onSubmit={handleSubmit} className="flex gap-2">
            <Input 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask your coach anything..."
              className="flex-1 rounded-xl px-4 py-6 bg-muted/50 border-border focus-visible:ring-primary/30"
              disabled={isStreaming}
            />
            <Button 
              type="submit" 
              disabled={isStreaming || !input.trim()}
              className="rounded-xl h-12 w-12 p-0 shrink-0 shadow-md shadow-primary/20 transition-all hover:scale-105"
            >
              <Send className="w-5 h-5" />
            </Button>
          </form>
        </div>
      </Card>
    </div>
  );
}
