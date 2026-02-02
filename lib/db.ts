import { neon } from "@neondatabase/serverless";

function getDbConnection() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL environment variable is not set");
  }
  return neon(process.env.DATABASE_URL);
}

export async function initDatabase() {
  const sql = getDbConnection();
  await sql`
    CREATE TABLE IF NOT EXISTS chats (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      messages JSONB NOT NULL DEFAULT '[]',
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    )
  `;
}

export interface ChatRecord {
  id: string;
  title: string;
  messages: unknown[];
  created_at: Date;
  updated_at: Date;
}

export async function getChats(): Promise<ChatRecord[]> {
  const sql = getDbConnection();
  const rows = await sql`
    SELECT * FROM chats ORDER BY updated_at DESC
  `;
  return rows as ChatRecord[];
}

export async function getChat(id: string): Promise<ChatRecord | null> {
  const sql = getDbConnection();
  const rows = await sql`
    SELECT * FROM chats WHERE id = ${id}
  `;
  return (rows[0] as ChatRecord) || null;
}

export async function createChat(
  id: string,
  title: string,
  messages: unknown[] = []
): Promise<ChatRecord> {
  const sql = getDbConnection();
  const rows = await sql`
    INSERT INTO chats (id, title, messages)
    VALUES (${id}, ${title}, ${JSON.stringify(messages)})
    RETURNING *
  `;
  return rows[0] as ChatRecord;
}

export async function updateChat(
  id: string,
  title: string,
  messages: unknown[]
): Promise<ChatRecord | null> {
  const sql = getDbConnection();
  const rows = await sql`
    UPDATE chats
    SET title = ${title}, messages = ${JSON.stringify(messages)}, updated_at = NOW()
    WHERE id = ${id}
    RETURNING *
  `;
  return (rows[0] as ChatRecord) || null;
}

export async function deleteChat(id: string): Promise<boolean> {
  const sql = getDbConnection();
  await sql`
    DELETE FROM chats WHERE id = ${id}
  `;
  return true;
}
