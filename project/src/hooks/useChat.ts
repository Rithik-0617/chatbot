import { useState, useRef, useEffect } from 'react';
import { Message, Chat, ChatResponse, ChatRequest } from '../types/chat';

const BACKEND_URL = 'http://127.0.0.1:8000';

export function useChat() {
  const [chats, setChats] = useState<Chat[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ 
      behavior: 'smooth',
      block: 'end'
    });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  // Load all chats on mount
  useEffect(() => {
    loadChats();
  }, []);

  // Load messages when chat changes
  useEffect(() => {
    if (currentChatId) {
      loadMessages(currentChatId);
    } else {
      setMessages([]);
    }
  }, [currentChatId]);

  const loadChats = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/chats`);
      if (response.ok) {
        const chatsData = await response.json();
        const formattedChats = chatsData.map((chat: any) => ({
          id: chat.id,
          title: chat.title,
          createdAt: new Date(chat.created_at),
          lastMessageAt: chat.last_message_at ? new Date(chat.last_message_at) : undefined
        }));
        setChats(formattedChats);
        
        // Select first chat if none selected
        if (formattedChats.length > 0 && !currentChatId) {
          setCurrentChatId(formattedChats[0].id);
        }
      }
    } catch (error) {
      console.error('Failed to load chats:', error);
    }
  };

  const loadMessages = async (chatId: string) => {
    try {
      const response = await fetch(`${BACKEND_URL}/chats/${chatId}/messages`);
      if (response.ok) {
        const messagesData = await response.json();
        const loadedMessages: Message[] = messagesData.map((msg: any) => ({
          id: msg.id,
          text: msg.text,
          isUser: msg.is_user,
          timestamp: new Date(msg.timestamp),
        }));
        setMessages(loadedMessages);
      }
    } catch (error) {
      console.error('Failed to load messages:', error);
      setMessages([]);
    }
  };

  const createChat = async (title?: string) => {
    try {
      const response = await fetch(`${BACKEND_URL}/chats`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title: title || 'New Chat' }),
      });

      if (response.ok) {
        const newChatData = await response.json();
        const newChat: Chat = {
          id: newChatData.id,
          title: newChatData.title,
          createdAt: new Date(newChatData.created_at),
          lastMessageAt: newChatData.last_message_at ? new Date(newChatData.last_message_at) : undefined
        };
        setChats(prev => [newChat, ...prev]);
        setCurrentChatId(newChat.id);
        return newChat.id;
      }
    } catch (error) {
      console.error('Failed to create chat:', error);
    }
    return null;
  };

  const selectChat = (chatId: string) => {
    setCurrentChatId(chatId);
  };

  const sendMessage = async (messageText: string) => {
    let chatId = currentChatId;
    
    // Create new chat if none exists
    if (!chatId) {
      chatId = await createChat(messageText.slice(0, 50) + '...');
      if (!chatId) return;
    }

    // Add user message immediately
    const userMessage: Message = {
      id: Date.now().toString(),
      text: messageText,
      isUser: true,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setIsTyping(true);

    try {
      const request: ChatRequest = {
        message: messageText,
        chat_id: chatId,
      };

      const response = await fetch(`${BACKEND_URL}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        // Try to get error details from response
        let errorMessage = 'Sorry, I couldn\'t process your request right now.';
        try {
          const errorData = await response.json();
          if (response.status === 402) {
            errorMessage = 'OpenRouter API credits exhausted. Please add credits to your account at https://openrouter.ai/settings/credits or switch to the local LLM backend.';
          } else if (response.status === 401) {
            errorMessage = 'API authentication failed. Please check your API key configuration.';
          } else if (response.status === 429) {
            errorMessage = 'API rate limit exceeded. Please try again in a moment.';
          } else if (errorData.detail) {
            errorMessage = errorData.detail;
          }
        } catch (e) {
          // If we can't parse the error response, use default message
        }
        throw new Error(errorMessage);
      }

      const data: ChatResponse = await response.json();

      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: data.response || 'Sorry, I couldn\'t process your request right now.',
        isUser: false,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, aiMessage]);

      // Update chat's last message time and title if it's the first message
      setChats(prev => prev.map(chat => 
        chat.id === chatId 
          ? { 
              ...chat, 
              lastMessageAt: new Date(),
              title: messages.length === 0 ? messageText.slice(0, 50) + '...' : chat.title
            }
          : chat
      ));

    } catch (error) {
      console.error('Chat API error:', error);
      
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: error instanceof Error ? error.message : 'Sorry, I\'m having trouble connecting right now. Please make sure the FastAPI backend is running on http://127.0.0.1:8000',
        isUser: false,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  const regenerateMessage = async (messageId: string) => {
    const messageIndex = messages.findIndex(msg => msg.id === messageId);
    if (messageIndex === -1 || messages[messageIndex].isUser) return;

    // Find the user message that prompted this AI response
    const userMessageIndex = messageIndex - 1;
    if (userMessageIndex < 0 || !messages[userMessageIndex].isUser) return;

    const userMessage = messages[userMessageIndex];

    // Remove the current AI response
    setMessages(prev => prev.filter(msg => msg.id !== messageId));
    setIsTyping(true);

    try {
      const request: ChatRequest = {
        message: userMessage.text,
        chat_id: currentChatId!,
      };

      const response = await fetch(`${BACKEND_URL}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        // Try to get error details from response
        let errorMessage = 'Sorry, I couldn\'t process your request right now.';
        try {
          const errorData = await response.json();
          if (response.status === 402) {
            errorMessage = 'OpenRouter API credits exhausted. Please add credits to your account at https://openrouter.ai/settings/credits or switch to the local LLM backend.';
          } else if (response.status === 401) {
            errorMessage = 'API authentication failed. Please check your API key configuration.';
          } else if (response.status === 429) {
            errorMessage = 'API rate limit exceeded. Please try again in a moment.';
          } else if (errorData.detail) {
            errorMessage = errorData.detail;
          }
        } catch (e) {
          // If we can't parse the error response, use default message
        }
        throw new Error(errorMessage);
      }

      const data: ChatResponse = await response.json();

      const newAiMessage: Message = {
        id: Date.now().toString(),
        text: data.response || 'Sorry, I couldn\'t process your request right now.',
        isUser: false,
        timestamp: new Date(),
      };

      setMessages(prev => {
        const newMessages = [...prev];
        newMessages.splice(messageIndex, 0, newAiMessage);
        return newMessages;
      });
    } catch (error) {
      console.error('Chat API error:', error);
      
      const errorMessage: Message = {
        id: Date.now().toString(),
        text: error instanceof Error ? error.message : 'Sorry, I\'m having trouble connecting right now. Please make sure the FastAPI backend is running on http://127.0.0.1:8000',
        isUser: false,
        timestamp: new Date(),
      };

      setMessages(prev => {
        const newMessages = [...prev];
        newMessages.splice(messageIndex, 0, errorMessage);
        return newMessages;
      });
    } finally {
      setIsTyping(false);
    }
  };

  const deleteMessage = (messageId: string) => {
    setMessages(prev => prev.filter(msg => msg.id !== messageId));
  };

  return {
    chats,
    currentChatId,
    messages,
    isTyping,
    sendMessage,
    regenerateMessage,
    deleteMessage,
    messagesEndRef,
    createChat,
    selectChat,
    loadChats,
  };
}