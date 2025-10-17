import { ArrowUp, Plus, FileText, X } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import quack from '../imgs/quack.png';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://127.0.0.1:8000";

interface ChatMessage {
  sender: 'user' | 'bot';
  text: string;
}

interface ChatAreaProps {
  chatId?: number | null;
  setCurrentChatId?: (id: number) => void;
  triggerSidebarRefresh?: () => void;
}

export default function ChatArea({ chatId, setCurrentChatId, triggerSidebarRefresh }: ChatAreaProps) {
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom on new messages
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Load chat history when chatId changes
  useEffect(() => {
    if (chatId != null) {
      fetch(`${BACKEND_URL}/history/${chatId}`)
        .then(res => res.json())
        .then((data: ChatMessage[]) => setMessages(data))
        .catch(err => console.error(err));
    } else {
      setMessages([]);
    }
  }, [chatId]);

  const sendMessage = async () => {
    if (!message.trim() && !selectedFile) return;

    const userMessage: ChatMessage = { sender: 'user', text: message };
    let id = chatId;

    // If no chat exists, create one first
    if (!id) {
      try {
        const res = await fetch(`${BACKEND_URL}/new_conversation`, { method: 'POST' });
        const data = await res.json();
        id = data.conversation_id;
        setCurrentChatId && setCurrentChatId(id);
        triggerSidebarRefresh && triggerSidebarRefresh();
      } catch (err) {
        console.error('Error creating new conversation:', err);
        return;
      }
    }

    // Append user message
    setMessages(prev => [...prev, userMessage]);
    setMessage('');
    setSelectedFile(null);

    // Append typing placeholder
    const typingIndex = messages.length + 1; 
    setMessages(prev => [...prev, { sender: 'bot', text: 'Quacking...' }]);

    const formData = new FormData();
    formData.append('question', userMessage.text);
    formData.append('conversation_id', id.toString());
    if (selectedFile) formData.append('file', selectedFile);

    try {
      const response = await fetch(`${BACKEND_URL}/ask`, { method: 'POST', body: formData });
      const data = await response.json();

      // Replace the typing message with actual bot response
      setMessages(prev =>
        prev.map((msg, idx) =>
          idx === typingIndex ? { sender: 'bot', text: data.answer } : msg
        )
      );
    } catch (err) {
      console.error(err);
      setMessages(prev =>
        prev.map((msg, idx) =>
          idx === typingIndex ? { sender: 'bot', text: '⚠️ Error connecting to server.' } : msg
        )
      );
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="flex-1 bg-gray-900 flex flex-col">
      {/* Header */}
      <div className="border-b border-gray-800 p-5 flex items-center justify-between bg-gray-850 shadow-md">
        <div className="flex items-center gap-2">
          <img src={quack} alt="Quack" className="w-auto h-8 object-contain"/>
          <h2 className="text-white font-bold text-2xl">QuackGPT</h2>
        </div>
      </div>

      {/* Chat Window */}
      <div className="flex-1 p-6 overflow-y-auto flex flex-col gap-5 max-w-4xl mx-auto w-full">
        {/* Welcome message */}
        {messages.length === 0 && !chatId && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-center text-gray-300 mt-20"
          >
            <p className="text-3xl font-bold mb-3">
                👋 Hi, I am QuackGPT  
                <img src={quack} alt="Quack" className="h-8 w-10 object-contain inline align-middle" />
            </p>

            <p className="text-lg text-gray-400">How can I help you today?</p>
          </motion.div>
        )}

        <AnimatePresence initial={false}>
          {messages.map((msg, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              className={`px-6 py-4 rounded-3xl shadow-lg text-lg leading-relaxed max-w-[75%] break-words ${
                msg.sender === 'user'
                  ? 'self-end bg-gradient-to-r from-green-500 to-green-600 text-white'
                  : 'self-start bg-gray-700 text-gray-100'
              }`}
            >
              {msg.text === 'Quacking...' ? (
                <span className="animate-pulse">Quacking...</span>
              ) : msg.text}
            </motion.div>
          ))}
        </AnimatePresence>

        <div ref={chatEndRef}></div>
      </div>

      {/* File Preview */}
      <AnimatePresence>
        {selectedFile && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.3 }}
            className="max-w-4xl mx-auto w-full px-5 pb-2"
          >
            <div className="flex items-center justify-between bg-gray-800 text-white px-4 py-2 rounded-xl shadow-md">
              <div className="flex items-center gap-3">
                <FileText className="w-5 h-5 text-green-400" />
                <span className="truncate max-w-xs">{selectedFile.name}</span>
              </div>
              <button
                className="text-red-400 hover:text-red-500"
                onClick={() => setSelectedFile(null)}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Input Area */}
      <div className="p-5 border-t border-gray-800 flex gap-3 items-center max-w-4xl mx-auto w-full bg-gray-850">
        <button
          className="bg-gray-700 p-4 rounded-2xl hover:bg-gray-600 hover:scale-105 transition-transform transition-colors flex items-center justify-center"
          onClick={() => fileInputRef.current?.click()}
        >
          <Plus className="w-6 h-6 text-white" />
        </button>
        <input
          type="file"
          ref={fileInputRef}
          style={{ display: 'none' }}
          onChange={(e) => setSelectedFile(e.target.files ? e.target.files[0] : null)}
        />
        <input
          type="text"
          placeholder="Type your message here..."
          value={message}
          onChange={e => setMessage(e.target.value)}
          onKeyDown={handleKeyDown}
          className="flex-1 bg-gray-800 text-white px-5 py-4 rounded-2xl outline-none text-lg placeholder-gray-400"
        />
        <button
          onClick={sendMessage}
          className="bg-green-500 p-4 rounded-2xl hover:bg-green-600 hover:scale-105 transition-transform transition-colors"
        >
          <ArrowUp className="w-6 h-6 text-white" />
        </button>
      </div>
    </div>
  );
}
