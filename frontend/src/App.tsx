import { useState } from "react";
import Sidebar from "./components/Sidebar";
import ChatArea from "./components/ChatArea";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://127.0.0.1:8000";

function App() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [currentChatId, setCurrentChatId] = useState<number | null>(null);
  const [refreshSidebar, setRefreshSidebar] = useState(false);

  const handleNewChat = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/new_conversation`, { method: "POST" });
      const data = await res.json();
      setCurrentChatId(data.conversation_id);
      setRefreshSidebar(prev => !prev);
    } catch (err) {
      console.error("Error creating new chat:", err);
    }
  };

  const handleSelectChat = (chatId: number) => {
    setCurrentChatId(chatId);
  };

  return (
    <div className="flex h-screen bg-gray-900 text-white">
      <Sidebar
        isCollapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        refreshTrigger={refreshSidebar}
      />
      {/* Removed key prop to prevent remounting */}
      <ChatArea
        chatId={currentChatId}
        setCurrentChatId={setCurrentChatId}
        triggerSidebarRefresh={() => setRefreshSidebar(prev => !prev)}
      />
    </div>
  );
}

export default App;
