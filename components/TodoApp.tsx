'use client';

import { useState, useEffect, useCallback } from 'react';
import { Todo } from '@/types';
import { getSupabaseClient } from '@/lib/supabase';
import TodoItem from '@/components/TodoItem';

type FilterMode = 'all' | 'active' | 'completed';

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}

const LOCAL_STORAGE_KEY = 'todo-app-items';

export default function TodoApp() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [filter, setFilter] = useState<FilterMode>('all');
  const [useSupabase, setUseSupabase] = useState(false);
  const [loading, setLoading] = useState(true);

  // Check Supabase availability once
  useEffect(() => {
    const client = getSupabaseClient();
    if (client) {
      setUseSupabase(true);
    }
  }, []);

  // Load todos
  const loadTodos = useCallback(async () => {
    setLoading(true);
    if (useSupabase) {
      const client = getSupabaseClient();
      if (client) {
        const { data, error } = await client
          .from('todos')
          .select('*')
          .order('created_at', { ascending: false });
        if (!error && data) {
          const mapped: Todo[] = data.map((row: { id: string; text: string; completed: boolean; created_at: string }) => ({
            id: row.id,
            text: row.text,
            completed: row.completed,
            createdAt: row.created_at,
          }));
          setTodos(mapped);
        }
      }
    } else {
      try {
        const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (stored) {
          setTodos(JSON.parse(stored) as Todo[]);
        }
      } catch {
        // ignore
      }
    }
    setLoading(false);
  }, [useSupabase]);

  useEffect(() => {
    loadTodos();
  }, [loadTodos]);

  // Persist to localStorage when not using Supabase
  useEffect(() => {
    if (!useSupabase && !loading) {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(todos));
    }
  }, [todos, useSupabase, loading]);

  async function addTodo() {
    const trimmed = inputValue.trim();
    if (trimmed.length === 0) return;

    const newTodo: Todo = {
      id: generateId(),
      text: trimmed,
      completed: false,
      createdAt: new Date().toISOString(),
    };

    if (useSupabase) {
      const client = getSupabaseClient();
      if (client) {
        await client.from('todos').insert({
          id: newTodo.id,
          text: newTodo.text,
          completed: newTodo.completed,
          created_at: newTodo.createdAt,
        });
      }
    }

    setTodos((prev) => [newTodo, ...prev]);
    setInputValue('');
  }

  async function toggleTodo(id: string) {
    const target = todos.find((t) => t.id === id);
    if (!target) return;

    if (useSupabase) {
      const client = getSupabaseClient();
      if (client) {
        await client.from('todos').update({ completed: !target.completed }).eq('id', id);
      }
    }

    setTodos((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)),
    );
  }

  async function deleteTodo(id: string) {
    if (useSupabase) {
      const client = getSupabaseClient();
      if (client) {
        await client.from('todos').delete().eq('id', id);
      }
    }

    setTodos((prev) => prev.filter((t) => t.id !== id));
  }

  async function editTodo(id: string, newText: string) {
    if (useSupabase) {
      const client = getSupabaseClient();
      if (client) {
        await client.from('todos').update({ text: newText }).eq('id', id);
      }
    }

    setTodos((prev) =>
      prev.map((t) => (t.id === id ? { ...t, text: newText } : t)),
    );
  }

  async function clearCompleted() {
    const completedIds = todos.filter((t) => t.completed).map((t) => t.id);
    if (completedIds.length === 0) return;

    if (useSupabase) {
      const client = getSupabaseClient();
      if (client) {
        await client.from('todos').delete().in('id', completedIds);
      }
    }

    setTodos((prev) => prev.filter((t) => !t.completed));
  }

  const filteredTodos = todos.filter((t) => {
    if (filter === 'active') return !t.completed;
    if (filter === 'completed') return t.completed;
    return true;
  });

  const activeCount = todos.filter((t) => !t.completed).length;
  const completedCount = todos.filter((t) => t.completed).length;

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      addTodo();
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      {/* Header */}
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-gray-900">
          <span className="text-indigo-600">✓</span> Todo App
        </h1>
        <p className="mt-2 text-sm text-gray-500">
          {useSupabase ? 'Connected to Supabase' : 'Using local storage'}
        </p>
      </div>

      {/* Input */}
      <div className="mb-6 flex gap-2">
        <input
          type="text"
          value={inputValue}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="What needs to be done?"
          className="flex-1 rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm shadow-sm outline-none transition-all placeholder:text-gray-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200"
        />
        <button
          onClick={addTodo}
          disabled={inputValue.trim().length === 0}
          className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Add
        </button>
      </div>

      {/* Filters */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex gap-1">
          {(['all', 'active', 'completed'] as FilterMode[]).map((mode) => (
            <button
              key={mode}
              onClick={() => setFilter(mode)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                filter === mode
                  ? 'bg-indigo-100 text-indigo-700'
                  : 'text-gray-500 hover:bg-gray-100 hover:text-gray-700'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-400">
            {activeCount} item{activeCount !== 1 ? 's' : ''} left
          </span>
          {completedCount > 0 && (
            <button
              onClick={clearCompleted}
              className="text-xs text-red-400 transition-colors hover:text-red-600"
            >
              Clear completed
            </button>
          )}
        </div>
      </div>

      {/* Todo list */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
        </div>
      ) : filteredTodos.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="mb-3 text-5xl">
            {filter === 'completed' ? '🎉' : '📝'}
          </div>
          <p className="text-sm text-gray-400">
            {filter === 'all' && 'No todos yet. Add one above!'}
            {filter === 'active' && 'No active todos. Great job!'}
            {filter === 'completed' && 'No completed todos yet.'}
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {filteredTodos.map((todo) => (
            <TodoItem
              key={todo.id}
              todo={todo}
              onToggle={toggleTodo}
              onDelete={deleteTodo}
              onEdit={editTodo}
            />
          ))}
        </ul>
      )}

      {/* Footer */}
      <div className="mt-8 text-center text-xs text-gray-400">
        Double-click a todo to edit it
      </div>
    </div>
  );
}
