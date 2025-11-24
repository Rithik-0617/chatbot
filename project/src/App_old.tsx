import { motion } from 'framer-motion';
import { useState } from 'react';
import ChatMessage from './components/ChatMessage';
import ChatInput from './components/ChatInput';
import LoaderDots from './components/LoaderDots';
import { useChat } from './hooks/useChat';
import { Bot, Sparkles, Plus, MessageSquare, Menu, X, PlusCircle } from 'lucide-react';

function App() {
  const { 
    chats, 
    currentChatId, 
    messages, 
    isTyping, 
    sendMessage, 
    regenerateMessage, 
    deleteMessage, 
    messagesEndRef, 
    createChat, 
    selectChat 
  } = useChat();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleNewChat = () => {
    createChat();
    setSidebarOpen(false);
  };

  const handleSelectChat = (chatId: string) => {
    selectChat(chatId);
    setSidebarOpen(false);
  };

  const currentChat = chats.find(chat => chat.id === currentChatId);

  const messageActions = {
    onCopy: (messageId: string) => {
      const message = messages.find(m => m.id === messageId);
      if (message) {
        navigator.clipboard.writeText(message.text);
      }
    },
    onRegenerate: regenerateMessage,
    onDelete: deleteMessage,
  };

  return (
    <div className="h-screen bg-gray-900 flex overflow-hidden">
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <motion.div 
        initial={false}
        animate={{ x: 0 }}
        className="hidden lg:flex w-80 bg-gray-800 border-r border-gray-700 shadow-2xl flex-shrink-0"
      >
        <div className="flex flex-col h-full w-full">
          {/* Sidebar Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-700">
            <motion.h1 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="text-xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent"
            >
              Nova AI
            </motion.h1>
          </div>

          {/* New Chat Button */}
          <div className="p-4">
            <motion.button
              onClick={handleNewChat}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full flex items-center justify-center space-x-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-4 py-3 rounded-lg transition-all duration-200 shadow-lg"
            >
              <Plus size={20} />
              <span className="font-medium">New Chat</span>
            </motion.button>
          </div>

          {/* Chat List */}
          <div className="flex-1 overflow-y-auto px-4 pb-4">
            <div className="space-y-2">
              {chats.length === 0 ? (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-center text-gray-400 py-8"
                >
                  <MessageSquare size={32} className="mx-auto mb-4 opacity-50" />
                  <p className="text-sm">No chats yet</p>
                  <p className="text-xs text-gray-500 mt-1">Create a new chat to get started</p>
                </motion.div>
              ) : (
                chats.map((chat, index) => (
                  <motion.button
                    key={chat.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    onClick={() => handleSelectChat(chat.id)}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className={`w-full text-left p-3 rounded-lg transition-all duration-200 group
                      ${chat.id === currentChatId
                        ? 'bg-gradient-to-r from-blue-600/20 to-purple-600/20 border border-blue-500/30 text-white'
                        : 'text-gray-300 hover:bg-gray-700/50 border border-transparent'
                      }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2 mb-1">
                          <MessageSquare size={14} className={chat.id === currentChatId ? 'text-blue-400' : 'text-gray-500'} />
                          <p className="text-sm font-medium truncate">{chat.title}</p>
                        </div>
                        <p className={`text-xs ${chat.id === currentChatId ? 'text-gray-300' : 'text-gray-500'}`}>
                          {chat.lastMessageAt ? new Date(chat.lastMessageAt).toLocaleDateString() : new Date(chat.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      {chat.id === currentChatId && (
                        <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 animate-pulse"></div>
                      )}
                    </div>
                  </motion.button>
                ))
              )}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Mobile Sidebar */}
      <motion.div 
        initial={{ x: -320 }}
        animate={{ x: sidebarOpen ? 0 : -320 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="fixed inset-y-0 left-0 z-50 w-80 bg-gray-800 border-r border-gray-700 shadow-2xl lg:hidden"
      >
        <div className="flex flex-col h-full">
          {/* Sidebar Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-700">
            <motion.h1 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="text-xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent"
            >
              Nova AI
            </motion.h1>
            <button
              onClick={() => setSidebarOpen(false)}
              className="p-2 rounded-lg hover:bg-gray-700 transition-colors text-gray-400 hover:text-white"
            >
              <X size={20} />
            </button>
          </div>

          {/* New Chat Button */}
          <div className="p-4">
            <motion.button
              onClick={handleNewChat}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full flex items-center justify-center space-x-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-4 py-3 rounded-lg transition-all duration-200 shadow-lg"
            >
              <Plus size={20} />
              <span className="font-medium">New Chat</span>
            </motion.button>
          </div>

          {/* Chat List */}
          <div className="flex-1 overflow-y-auto px-4 pb-4">
            <div className="space-y-2">
              {chats.length === 0 ? (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-center text-gray-400 py-8"
                >
                  <MessageSquare size={32} className="mx-auto mb-4 opacity-50" />
                  <p className="text-sm">No chats yet</p>
                  <p className="text-xs text-gray-500 mt-1">Create a new chat to get started</p>
                </motion.div>
              ) : (
                chats.map((chat, index) => (
                  <motion.button
                    key={chat.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    onClick={() => handleSelectChat(chat.id)}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className={`w-full text-left p-3 rounded-lg transition-all duration-200 group
                      ${chat.id === currentChatId
                        ? 'bg-gradient-to-r from-blue-600/20 to-purple-600/20 border border-blue-500/30 text-white'
                        : 'text-gray-300 hover:bg-gray-700/50 border border-transparent'
                      }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2 mb-1">
                          <MessageSquare size={14} className={chat.id === currentChatId ? 'text-blue-400' : 'text-gray-500'} />
                          <p className="text-sm font-medium truncate">{chat.title}</p>
                        </div>
                        <p className={`text-xs ${chat.id === currentChatId ? 'text-gray-300' : 'text-gray-500'}`}>
                          {chat.lastMessageAt ? new Date(chat.lastMessageAt).toLocaleDateString() : new Date(chat.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      {chat.id === currentChatId && (
                        <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 animate-pulse"></div>
                      )}
                    </div>
                  </motion.button>
                ))
              )}
            </div>
          </div>
        </div>
      </motion.div>
        <div className="flex flex-col h-full">
          {/* Sidebar Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-700">
            <motion.h1 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="text-xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent"
            >
              Nova AI
            </motion.h1>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-2 rounded-lg hover:bg-gray-700 transition-colors text-gray-400 hover:text-white"
            >
              <X size={20} />
            </button>
          </div>

          {/* New Chat Button */}
          <div className="p-4">
            <motion.button
              onClick={handleNewChat}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full flex items-center justify-center space-x-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-4 py-3 rounded-lg transition-all duration-200 shadow-lg"
            >
              <Plus size={20} />
              <span className="font-medium">New Chat</span>
            </motion.button>
          </div>

          {/* Chat List */}
          <div className="flex-1 overflow-y-auto px-4 pb-4">
            <div className="space-y-2">
              {chats.length === 0 ? (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-center text-gray-400 py-8"
                >
                  <MessageSquare size={32} className="mx-auto mb-4 opacity-50" />
                  <p className="text-sm">No chats yet</p>
                  <p className="text-xs text-gray-500 mt-1">Create a new chat to get started</p>
                </motion.div>
              ) : (
                chats.map((chat, index) => (
                  <motion.button
                    key={chat.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    onClick={() => handleSelectChat(chat.id)}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className={`w-full text-left p-3 rounded-lg transition-all duration-200 group
                      ${chat.id === currentChatId
                        ? 'bg-gradient-to-r from-blue-600/20 to-purple-600/20 border border-blue-500/30 text-white'
                        : 'text-gray-300 hover:bg-gray-700/50 border border-transparent'
                      }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2 mb-1">
                          <MessageSquare size={14} className={chat.id === currentChatId ? 'text-blue-400' : 'text-gray-500'} />
                          <p className="text-sm font-medium truncate">{chat.title}</p>
                        </div>
                        <p className={`text-xs ${chat.id === currentChatId ? 'text-gray-300' : 'text-gray-500'}`}>
                          {chat.lastMessageAt ? new Date(chat.lastMessageAt).toLocaleDateString() : new Date(chat.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      {chat.id === currentChatId && (
                        <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 animate-pulse"></div>
                      )}
                    </div>
                  </motion.button>
                ))
              )}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <motion.header 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="bg-gray-800 border-b border-gray-700 px-4 py-3 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {/* Hamburger Menu Button */}
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-lg hover:bg-gray-700 transition-colors text-gray-400 hover:text-white"
              >
                <Menu size={24} />
              </motion.button>
              
              {/* Chat Info */}
              <div className="flex items-center space-x-3">
                <motion.div
                  animate={{ rotate: [0, 360] }}
                  transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                  className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg"
                >
                  <Bot size={20} className="text-white" />
                </motion.div>
                <div className="hidden sm:block">
                  <h2 className="font-semibold text-white flex items-center gap-2">
                    {currentChat?.title || 'Nova AI Assistant'}
                    <motion.div
                      animate={{ scale: [1, 1.2, 1] }}
                      transition={{ duration: 2, repeat: Infinity }}
                    >
                      <Sparkles size={16} className="text-yellow-400" />
                    </motion.div>
                  </h2>
                  <p className="text-xs text-gray-400">AI Assistant • Online</p>
                </div>
              </div>
            </div>
            
            {/* New Chat Icon */}
            <div className="flex items-center gap-2">
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={handleNewChat}
                className="p-2.5 rounded-lg hover:bg-gray-700 transition-colors text-gray-400 hover:text-white group"
                title="New Chat"
              >
                <PlusCircle size={24} className="group-hover:text-blue-400 transition-colors" />
              </motion.button>
            </div>
          </div>
        </motion.header>

        {/* Messages Area */}
        <div className="flex-1 overflow-hidden bg-gradient-to-b from-gray-900 to-gray-800">
          <div className="h-full overflow-y-auto">
            {messages.length === 0 ? (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="h-full flex items-center justify-center"
              >
                <div className="text-center max-w-2xl mx-auto px-6">
                  <motion.div
                    animate={{ 
                      rotate: [0, 360],
                      scale: [1, 1.1, 1]
                    }}
                    transition={{ 
                      rotate: { duration: 20, repeat: Infinity, ease: "linear" },
                      scale: { duration: 3, repeat: Infinity }
                    }}
                    className="w-24 h-24 bg-gradient-to-br from-blue-500 to-purple-600 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-2xl"
                  >
                    <Bot size={40} className="text-white" />
                  </motion.div>
                  
                  <motion.h3 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="text-3xl font-bold mb-4 bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent"
                  >
                    Welcome to Nova AI
                  </motion.h3>
                  
                  <motion.p 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="text-gray-400 mb-8 text-lg leading-relaxed"
                  >
                    Your intelligent AI assistant powered by advanced language models and vector memory. 
                    Start a conversation to explore endless possibilities.
                  </motion.p>
                  
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm max-w-lg mx-auto"
                  >
                    <div className="p-4 bg-gray-800/50 rounded-xl border border-gray-700/50 backdrop-blur-sm hover:bg-gray-800/70 transition-colors">
                      <div className="text-blue-400 font-semibold mb-2 flex items-center gap-2">
                        💡 <span>Ask Anything</span>
                      </div>
                      <div className="text-gray-400">Get intelligent answers to your questions</div>
                    </div>
                    <div className="p-4 bg-gray-800/50 rounded-xl border border-gray-700/50 backdrop-blur-sm hover:bg-gray-800/70 transition-colors">
                      <div className="text-purple-400 font-semibold mb-2 flex items-center gap-2">
                        🔍 <span>Research</span>
                      </div>
                      <div className="text-gray-400">Explore topics with deep insights</div>
                    </div>
                    <div className="p-4 bg-gray-800/50 rounded-xl border border-gray-700/50 backdrop-blur-sm hover:bg-gray-800/70 transition-colors">
                      <div className="text-green-400 font-semibold mb-2 flex items-center gap-2">
                        💻 <span>Code Help</span>
                      </div>
                      <div className="text-gray-400">Programming assistance and debugging</div>
                    </div>
                    <div className="p-4 bg-gray-800/50 rounded-xl border border-gray-700/50 backdrop-blur-sm hover:bg-gray-800/70 transition-colors">
                      <div className="text-orange-400 font-semibold mb-2 flex items-center gap-2">
                        ✍️ <span>Writing</span>
                      </div>
                      <div className="text-gray-400">Creative content and writing support</div>
                    </div>
                  </motion.div>
                </div>
              </motion.div>
            ) : (
              <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
                {messages.map((message, index) => (
                  <motion.div
                    key={message.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <ChatMessage
                      message={message.text}
                      isUser={message.isUser}
                      timestamp={message.timestamp}
                      messageId={message.id}
                      actions={messageActions}
                    />
                  </motion.div>
                ))}
                
                {isTyping && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex items-start gap-4"
                  >
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center flex-shrink-0">
                      <Bot size={20} className="text-white" />
                    </div>
                    <div className="flex-1 bg-gray-800/50 rounded-2xl p-4 max-w-4xl backdrop-blur-sm">
                      <LoaderDots />
                    </div>
                  </motion.div>
                )}
                
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>
        </div>

        {/* Chat Input */}
        <div className="p-4 bg-gray-800 border-t border-gray-700">
          <div className="max-w-4xl mx-auto">
            <ChatInput onSendMessage={sendMessage} disabled={isTyping} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;