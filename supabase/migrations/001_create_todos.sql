-- Run this SQL in the Supabase SQL Editor to create the todos table.
-- After running, go to Database panel in Summon and click "Refresh schema".

CREATE TABLE IF NOT EXISTS todos (
  id TEXT PRIMARY KEY,
  text TEXT NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE todos ENABLE ROW LEVEL SECURITY;

-- Allow anonymous users to read todos
CREATE POLICY "anon_select_todos" ON todos
  FOR SELECT TO anon USING (true);

-- Allow anonymous users to insert todos
CREATE POLICY "anon_insert_todos" ON todos
  FOR INSERT TO anon WITH CHECK (true);

-- Allow anonymous users to update todos
CREATE POLICY "anon_update_todos" ON todos
  FOR UPDATE TO anon USING (true) WITH CHECK (true);

-- Allow anonymous users to delete todos
CREATE POLICY "anon_delete_todos" ON todos
  FOR DELETE TO anon USING (true);
