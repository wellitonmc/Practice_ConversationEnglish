
import React, { useRef, useEffect } from 'react';
import { TranscriptionMessage } from '../types';
import { UserIcon, AiIcon } from './Icons';

interface ConversationViewProps {
  messages: TranscriptionMessage[];
}

const MessageBubble: React.FC<{ message: TranscriptionMessage }> = ({ message }) => {
  const isUser = message.speaker === 'user';

  return (
    <div className={`flex items-start gap-3 my-4 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && (
        <div className="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center flex-shrink-0">
          <AiIcon className="w-5 h-5 text-gray-600 dark:text-gray-300" />
        </div>
      )}
      <div 
        className={`
          max-w-xs md:max-w-md lg:max-w-lg p-3 rounded-xl
          ${isUser 
            ? 'bg-blue-500 text-white rounded-br-none' 
            : 'bg-gray-200 dark:bg-gray-800 text-gray-800 dark:text-gray-200 rounded-bl-none'
          }
          ${!message.isFinal ? 'opacity-70' : ''}
        `}
      >
        <p className="text-base">{message.text}</p>
      </div>
       {isUser && (
        <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center flex-shrink-0">
          <UserIcon className="w-5 h-5 text-blue-600 dark:text-blue-300" />
        </div>
      )}
    </div>
  );
};


export const ConversationView: React.FC<ConversationViewProps> = ({ messages }) => {
  const endOfMessagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div className="flex-grow flex flex-col items-center justify-center p-4 text-center">
        <div className="w-16 h-16 text-gray-300 dark:text-gray-600">
           <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 0 0 6-6v-1.5a6 6 0 0 0-12 0v1.5a6 6 0 0 0 6 6Z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 12.75a3 3 0 0 0 3-3v-1.5a3 3 0 0 0-6 0v1.5a3 3 0 0 0 3 3Z" />
           </svg>
        </div>
        <p className="mt-4 text-lg font-medium text-gray-500 dark:text-gray-400">
          Your conversation will appear here.
        </p>
        <p className="text-sm text-gray-400 dark:text-gray-500">
          Select a scenario and press the microphone to start.
        </p>
      </div>
    );
  }

  return (
    <div className="flex-grow p-4 overflow-y-auto">
      {messages.map((msg, index) => (
        <MessageBubble key={index} message={msg} />
      ))}
      <div ref={endOfMessagesRef} />
    </div>
  );
};
