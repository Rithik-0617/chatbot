import { useState, KeyboardEvent } from 'react';
import { motion } from 'framer-motion';
import { Send } from 'lucide-react';

interface ChatInputProps {
  onSendMessage: (message: string) => void;
  disabled?: boolean;
}

export default function ChatInput({ onSendMessage, disabled = false }: ChatInputProps) {
  const [message, setMessage] = useState('');

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (message.trim() && !disabled) {
      onSendMessage(message.trim());
      setMessage('');
    }
  };

  const handleKeyPress = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  // Auto-resize textarea
  const adjustTextareaHeight = (target: HTMLTextAreaElement) => {
    target.style.height = 'auto';
    target.style.height = Math.min(target.scrollHeight, 120) + 'px';
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setMessage(e.target.value);
    adjustTextareaHeight(e.target);
  };

  return (
    <motion.div 
      initial={{ y: 50, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="bg-gray-800/95 backdrop-blur-sm border-t border-gray-700/50"
    >
      <div className="p-4">
        <form onSubmit={handleSubmit} className="flex items-end gap-3 max-w-4xl mx-auto">
          <div className="flex-1 relative">
            <motion.div
              whileFocus={{ scale: 1.01 }}
              className="relative"
            >
              <textarea
                value={message}
                onChange={handleInputChange}
                onKeyPress={handleKeyPress}
                placeholder={disabled ? "AI is thinking..." : "Type your message... (Enter to send, Shift+Enter for new line)"}
                disabled={disabled}
                className={`
                  w-full px-4 py-3 pr-12
                  bg-gray-700/50 border border-gray-600/50 rounded-2xl
                  text-gray-100 placeholder-gray-400
                  resize-none overflow-y-auto
                  focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50
                  transition-all duration-300
                  scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-gray-800
                  ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
                `}
                style={{ 
                  minHeight: '52px', 
                  maxHeight: '120px',
                  lineHeight: '1.5'
                }}
                rows={1}
              />
              {message.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="absolute bottom-2 right-2 text-xs text-gray-500"
                >
                  {message.length}
                </motion.div>
              )}
            </motion.div>
          </div>
          
          <motion.button
            type="submit"
            disabled={!message.trim() || disabled}
            whileHover={message.trim() && !disabled ? { scale: 1.05, rotate: 5 } : {}}
            whileTap={message.trim() && !disabled ? { scale: 0.95 } : {}}
            className={`
              p-3.5 rounded-2xl transition-all duration-300 flex items-center justify-center
              min-w-[52px] h-[52px]
              ${message.trim() && !disabled
                ? 'bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg hover:shadow-blue-500/25 transform'
                : 'bg-gray-700/50 text-gray-500 cursor-not-allowed border border-gray-600/50'
              }
            `}
          >
            {disabled ? (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray="31.416" strokeDashoffset="31.416">
                    <animate attributeName="stroke-dasharray" dur="2s" values="0 31.416;15.708 15.708;0 31.416" repeatCount="indefinite"/>
                    <animate attributeName="stroke-dashoffset" dur="2s" values="0;-15.708;-31.416" repeatCount="indefinite"/>
                  </circle>
                </svg>
              </motion.div>
            ) : (
              <Send size={20} className={message.trim() ? 'text-white' : 'text-gray-500'} />
            )}
          </motion.button>
        </form>
      </div>
    </motion.div>
  );
}