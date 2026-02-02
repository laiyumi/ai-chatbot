"use client";

import { useChat } from "@ai-sdk/react";
import { useState, useEffect, useCallback, useId } from "react";
import { DefaultChatTransport, type UIMessage } from "ai";

interface ChatRecord {
  id: string;
  title: string;
  messages: UIMessage[];
  created_at: string;
  updated_at: string;
}

function generateId() {
  return `chat-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

export default function Chat() {
  const [input, setInput] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [chatHistory, setChatHistory] = useState<ChatRecord[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string>(() =>
    generateId(),
  );
  const [initialMessages, setInitialMessages] = useState<UIMessage[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [isLoadingChat, setIsLoadingChat] = useState(false);
  const defaultId = useId();

  const fetchChatHistory = useCallback(async () => {
    try {
      const res = await fetch("/api/chats");
      if (res.ok) {
        const chats = await res.json();
        setChatHistory(chats);
      }
    } catch (error) {
      console.error("Failed to fetch chat history:", error);
    } finally {
      setIsLoadingHistory(false);
    }
  }, []);

  const { messages, sendMessage, status, error, regenerate, setMessages } =
    useChat({
      id: currentChatId || defaultId,
      messages: initialMessages,
      transport: new DefaultChatTransport({
        api: "/api/chat",
        body: () => ({
          chatId: currentChatId,
        }),
      }),
      onError: (error) => {
        console.error("Chat error:", error);
      },
      onFinish: () => {
        // Refresh chat history after AI response completes
        fetchChatHistory();
      },
    });

  const isLoading = status === "submitted" || status === "streaming";

  useEffect(() => {
    fetchChatHistory();
  }, [fetchChatHistory]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const message = input;
    setInput("");
    await sendMessage({ text: message });
  };

  const startNewChat = () => {
    const newChatId = generateId();
    setInitialMessages([]);
    setCurrentChatId(newChatId);
    setMessages([]);
  };

  const loadChat = async (chatId: string) => {
    if (chatId === currentChatId) return;
    setIsLoadingChat(true);
    try {
      const res = await fetch(`/api/chats/${chatId}`);
      if (res.ok) {
        const chat = await res.json();
        const loadedMessages = chat.messages || [];
        setInitialMessages(loadedMessages);
        setCurrentChatId(chat.id);
        setMessages(loadedMessages);
      }
    } catch (error) {
      console.error("Failed to load chat:", error);
    } finally {
      setIsLoadingChat(false);
    }
  };

  const handleDeleteChat = async (
    chatIdToDelete: string,
    e: React.MouseEvent,
  ) => {
    e.stopPropagation();
    try {
      await fetch(`/api/chats/${chatIdToDelete}`, { method: "DELETE" });
      fetchChatHistory();
      if (currentChatId === chatIdToDelete) {
        startNewChat();
      }
    } catch (error) {
      console.error("Failed to delete chat:", error);
    }
  };

  return (
    <div className="flex h-screen bg-zinc-50 dark:bg-zinc-900">
      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? "w-72" : "w-0"
        } fixed left-0 top-0 z-40 flex h-screen flex-col border-r border-zinc-200 bg-white transition-all duration-300 dark:border-zinc-800 dark:bg-zinc-950`}
      >
        {sidebarOpen && (
          <>
            <div className="flex items-center justify-between border-b border-zinc-200 p-4 dark:border-zinc-800">
              <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">
                Chat History
              </h2>
              <button
                onClick={startNewChat}
                className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
              >
                New Chat
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-2">
              {isLoadingHistory ? (
                <div className="flex items-center justify-center py-8">
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
                </div>
              ) : chatHistory.length === 0 ? (
                <p className="py-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
                  No chat history yet
                </p>
              ) : (
                <div className="space-y-1">
                  {chatHistory.map((chat) => (
                    <div
                      key={chat.id}
                      onClick={() => loadChat(chat.id)}
                      className={`group flex cursor-pointer items-center justify-between rounded-lg p-3 transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800 ${
                        currentChatId === chat.id
                          ? "bg-zinc-100 dark:bg-zinc-800"
                          : ""
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                          {chat.title}
                        </p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {new Date(chat.updated_at).toLocaleDateString()}{" "}
                          {new Date(chat.updated_at).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                      <button
                        onClick={(e) => handleDeleteChat(chat.id, e)}
                        className="ml-2 rounded p-1 text-zinc-400 opacity-0 transition-opacity hover:bg-red-100 hover:text-red-600 group-hover:opacity-100 dark:hover:bg-red-900/30"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M3 6h18" />
                          <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                          <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </aside>

      {/* Main Chat Area */}
      <div
        className={`flex flex-1 flex-col transition-all duration-300 ${sidebarOpen ? "ml-72" : "ml-0"}`}
      >
        <header
          className={`fixed top-0 right-0 z-30 flex items-center border-b border-zinc-200 bg-white px-4 py-4 transition-all duration-300 dark:border-zinc-800 dark:bg-zinc-950 ${sidebarOpen ? "left-72" : "left-0"}`}
        >
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="mr-4 rounded-lg p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-zinc-600 dark:text-zinc-400"
            >
              <rect width="18" height="18" x="3" y="3" rx="2" />
              <path d="M9 3v18" />
            </svg>
          </button>
          <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
            AI Chatbot
          </h1>
        </header>

        <main className="flex flex-1 flex-col pt-16">
          <div className="flex-1 overflow-y-auto p-4">
            <div className="mx-auto max-w-2xl space-y-4">
              {isLoadingChat && (
                <div className="flex h-[60vh] items-center justify-center">
                  <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
                </div>
              )}

              {!isLoadingChat && messages.length === 0 && (
                <div className="flex h-[60vh] items-center justify-center">
                  <p className="text-zinc-500 dark:text-zinc-400">
                    Send a message to start the conversation
                  </p>
                </div>
              )}

              {!isLoadingChat &&
                messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${
                      message.role === "user" ? "justify-end" : "justify-start"
                    }`}
                  >
                    <div
                      className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                        message.role === "user"
                          ? "bg-blue-600 text-white"
                          : "bg-zinc-200 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100"
                      }`}
                    >
                      <div className="mb-1 flex items-center gap-2">
                        <img
                          src={
                            message.role === "user"
                              ? "/user.png"
                              : "/chatbot.png"
                          }
                          alt={message.role === "user" ? "You" : "AI"}
                          className="h-8 w-8 rounded-full"
                        />
                        <span className="text-sm font-medium opacity-70">
                          {message.role === "user" ? "You" : "AI"}
                        </span>
                      </div>
                      <div className="whitespace-pre-wrap">
                        {message.parts?.map((part, i) => {
                          switch (part.type) {
                            case "text":
                              return (
                                <div key={`${message.id}-${i}`}>
                                  {part.text}
                                </div>
                              );
                          }
                        })}
                      </div>
                    </div>
                  </div>
                ))}

              {isLoading && messages[messages.length - 1]?.role === "user" && (
                <div className="flex justify-start">
                  <div className="max-w-[80%] rounded-2xl bg-zinc-200 px-4 py-3 dark:bg-zinc-800">
                    <p className="text-sm font-medium text-zinc-900 opacity-70 dark:text-zinc-100">
                      AI
                    </p>
                    <div className="flex items-center gap-1">
                      <span className="h-2 w-2 animate-bounce rounded-full bg-zinc-400 [animation-delay:-0.3s]"></span>
                      <span className="h-2 w-2 animate-bounce rounded-full bg-zinc-400 [animation-delay:-0.15s]"></span>
                      <span className="h-2 w-2 animate-bounce rounded-full bg-zinc-400"></span>
                    </div>
                  </div>
                </div>
              )}

              {error && (
                <div className="flex flex-col items-center gap-2 rounded-lg bg-red-50 p-4 dark:bg-red-950">
                  <p className="text-red-600 dark:text-red-400">
                    Something went wrong. Please try again.
                  </p>
                  <button
                    onClick={() => regenerate()}
                    className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
                  >
                    Retry
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="sticky bottom-0 border-t border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
            <form
              onSubmit={handleSubmit}
              className="mx-auto flex max-w-2xl gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type your message..."
                disabled={isLoading || isLoadingChat}
                className="flex-1 rounded-lg border border-zinc-300 bg-white px-4 py-3 text-zinc-900 placeholder-zinc-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder-zinc-400"
              />
              <button
                type="submit"
                disabled={isLoading || isLoadingChat || !input.trim()}
                className="rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:opacity-50"
              >
                {isLoading ? "Sending..." : "Send"}
              </button>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
}
