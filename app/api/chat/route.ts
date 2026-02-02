import {
  streamText,
  UIMessage,
  convertToModelMessages,
  createIdGenerator,
} from "ai";
import { openai } from "@ai-sdk/openai";
import { initDatabase, getChat, createChat, updateChat } from "@/lib/db";

export async function POST(req: Request) {
  const { messages, chatId }: { messages: UIMessage[]; chatId: string } =
    await req.json();

  await initDatabase();

  const result = streamText({
    model: openai("gpt-4o"),
    messages: await convertToModelMessages(messages),
  });

  return result.toUIMessageStreamResponse({
    originalMessages: messages,
    generateMessageId: createIdGenerator({
      prefix: "msg",
      size: 16,
    }),
    onFinish: async ({ messages: completedMessages }) => {
      const title =
        completedMessages[0]?.parts
          ?.filter((p) => p.type === "text")
          .map((p) => (p as { type: "text"; text: string }).text)
          .join("")
          .slice(0, 50) || "New Chat";

      const existingChat = await getChat(chatId);
      if (existingChat) {
        await updateChat(chatId, title, completedMessages);
      } else {
        await createChat(chatId, title, completedMessages);
      }
    },
  });
}
