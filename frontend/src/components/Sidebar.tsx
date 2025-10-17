import { MessageCircle, Settings, MenuIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://127.0.0.1:8000";

interface SidebarProps {
  isCollapsed: boolean;
  onToggle: () => void;
  onSelectChat?: (conversationId: number) => void;
  onNewChat?: () => void;
  refreshTrigger?: boolean;
}

interface ChatSession {
  conversation_id: number;
  title: string;
}

export default function Sidebar({ isCollapsed, onToggle, onSelectChat, onNewChat, refreshTrigger }: SidebarProps) {
  const [sessions, setSessions] = useState<ChatSession[]>([]);

  const loadChats = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/conversations`);
      const data: { id: number; title: string | null }[] = await res.json();

      const chatSessions: ChatSession[] = data.map(conv => ({
        conversation_id: conv.id,
        title: conv.title || "New Chat"
      }));

      setSessions(chatSessions);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadChats();
  }, [refreshTrigger]);

  const handleDelete = async (conversation_id: number) => {
    if (!confirm("Are you sure you want to delete this chat?")) return;
    await fetch(`${BACKEND_URL}/conversation/${conversation_id}`, { method: "DELETE" });
    setSessions(prev => prev.filter(s => s.conversation_id !== conversation_id));
  };

  return (
    <div
      className={`bg-gray-900 border-r border-gray-700 h-screen flex flex-col transition-all duration-300 ${
        isCollapsed ? 'w-16' : 'w-64'
      }`}
    >
      <div className="p-4 border-b border-gray-700 flex items-center gap-3">
        <button onClick={onToggle} className="p-2 hover:bg-gray-800 rounded-lg">
          <MenuIcon className="w-5 h-5 text-gray-300" />
        </button>
        {!isCollapsed && <h1 className="text-white font-semibold">QuackGPT</h1>}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        <button
          className="w-full flex items-center gap-3 p-3 text-gray-300 hover:bg-gray-800 rounded-lg transition-colors"
          onClick={async () => {
            if (onNewChat) await onNewChat();
          }}
        >
          <MessageCircle className="w-5 h-5" />
          {!isCollapsed && <span>New Chat</span>}
        </button>

        {!isCollapsed && sessions.length > 0 && (
          <div className="mt-4 space-y-1">
            {sessions.map((session) => (
              <div key={session.conversation_id} className="flex items-center justify-between">
                <button
                  className="w-full text-left p-2 text-gray-300 hover:bg-gray-800 rounded-lg text-sm truncate"
                  onClick={() => onSelectChat && onSelectChat(session.conversation_id)}
                >
                  {session.title}
                </button>
                <button
                  className="ml-2 text-red-500 hover:text-red-400"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(session.conversation_id);
                  }}
                >
                  🗑️
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
