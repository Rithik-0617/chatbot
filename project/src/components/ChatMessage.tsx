import { useState } from 'react';
import { motion } from 'framer-motion';
import { Copy, RotateCcw, Trash2 } from 'lucide-react';
import { MessageActions } from '../types/chat';

interface ChatMessageProps {
  message: string;
  isUser: boolean;
  timestamp?: Date;
  messageId: string;
  actions: MessageActions;
}

export default function ChatMessage({ message, isUser, timestamp, messageId, actions }: ChatMessageProps) {
  const [isHovered, setIsHovered] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      // Could add a toast notification here
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ 
        duration: 0.4, 
        ease: [0.25, 0.46, 0.45, 0.94],
        type: "spring",
        stiffness: 100
      }}
      className={`flex mb-4 ${isUser ? 'justify-end' : 'justify-start'}`}
      onMouseEnter={() => {
        setIsHovered(true);
      }}
      onMouseLeave={() => {
        setIsHovered(false);
      }}
    >
      <div className={`flex items-start space-x-3 max-w-xs sm:max-w-md lg:max-w-2xl relative ${isUser ? 'flex-row-reverse space-x-reverse' : ''}`}>
        {/* Avatar */}
        <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-medium ${
          isUser ? 'bg-blue-600' : 'bg-gray-600'
        }`}>
          {isUser ? 'U' : 'N'}
        </div>
        
        {/* Message bubble */}
        <div className="relative group">
          {/* Individual Floating Action Buttons for each message */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: -10 }}
            animate={{
              opacity: isHovered ? 1 : 0,
              scale: isHovered ? 1 : 0.8,
              y: isHovered ? 0 : -10
            }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="absolute -top-3 right-2 z-10"
          >
            <div className="bg-gray-800/95 backdrop-blur-sm rounded-full p-1 shadow-lg border border-gray-600/50 flex space-x-1">
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={handleCopy}
                className="p-2 bg-transparent hover:bg-gray-700 text-gray-300 hover:text-white rounded-full transition-colors duration-200"
                title="Copy message"
              >
                <Copy size={14} />
              </motion.button>

              {!isUser && (
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => actions.onRegenerate(messageId)}
                  className="p-2 bg-transparent hover:bg-gray-700 text-gray-300 hover:text-white rounded-full transition-colors duration-200"
                  title="Regenerate response"
                >
                  <RotateCcw size={14} />
                </motion.button>
              )}

              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => actions.onDelete(messageId)}
                className="p-2 bg-transparent hover:bg-red-700 text-gray-300 hover:text-white rounded-full transition-colors duration-200"
                title="Delete message"
              >
                <Trash2 size={14} />
              </motion.button>
            </div>
          </motion.div>          <div className={`px-4 py-3 rounded-2xl shadow-lg ${
            isUser 
              ? 'bg-blue-600 text-white rounded-br-md' 
              : 'bg-gray-700 text-gray-100 rounded-bl-md border border-gray-600'
          }`}>
            <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
              {message}
            </p>
            {timestamp && (
              <p className={`text-xs mt-2 opacity-70 ${isUser ? 'text-blue-100' : 'text-gray-400'}`}>
                {timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}