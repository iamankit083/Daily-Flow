import { useState, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { TOKEN_KEY } from "./use-auth";
import type { CoachMessage } from "@workspace/api-client-react/src/generated/api.schemas";
import { getGetCoachHistoryQueryKey } from "@workspace/api-client-react";

export function useChatStream() {
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingMessage, setStreamingMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const sendMessage = async (message: string) => {
    setIsStreaming(true);
    setStreamingMessage("");
    setError(null);

    const token = localStorage.getItem(TOKEN_KEY);
    
    try {
      // Optimistically add user message
      const tempId = Date.now().toString();
      const userMsg: CoachMessage = {
        id: tempId,
        role: "user",
        content: message,
        createdAt: new Date().toISOString()
      };
      
      queryClient.setQueryData(
        getGetCoachHistoryQueryKey(),
        (old: CoachMessage[] | undefined) => [...(old || []), userMsg]
      );

      const response = await fetch("/api/ai-coach/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { "Authorization": `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ message }),
      });

      if (!response.ok) {
        throw new Error("Failed to send message");
      }

      if (!response.body) {
        throw new Error("No response body");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullContent = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n").filter(line => line.trim() !== "");
        
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.done) {
                break;
              }
              if (data.content) {
                fullContent += data.content;
                setStreamingMessage(fullContent);
              }
            } catch (e) {
              // Ignore parse errors on incomplete chunks
            }
          }
        }
      }

      // Add final assistant message to cache
      const assistantMsg: CoachMessage = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: fullContent,
        createdAt: new Date().toISOString()
      };

      queryClient.setQueryData(
        getGetCoachHistoryQueryKey(),
        (old: CoachMessage[] | undefined) => [...(old || []), assistantMsg]
      );
      
    } catch (err) {
      console.error("Chat stream error:", err);
      setError(err instanceof Error ? err.message : "Failed to connect to AI Coach");
    } finally {
      setIsStreaming(false);
      setStreamingMessage("");
    }
  };

  return {
    sendMessage,
    isStreaming,
    streamingMessage,
    error
  };
}
