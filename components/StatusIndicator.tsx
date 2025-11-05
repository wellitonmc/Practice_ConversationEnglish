
import React from 'react';
import { SessionStatus } from '../types';

interface StatusIndicatorProps {
  status: SessionStatus;
}

export const StatusIndicator: React.FC<StatusIndicatorProps> = ({ status }) => {
  const getStatusInfo = () => {
    switch (status) {
      case SessionStatus.CONNECTING:
        return {
          text: 'Connecting...',
          color: 'bg-yellow-500',
          pulse: true,
        };
      case SessionStatus.CONNECTED:
        return {
          text: 'Listening... Talk now!',
          color: 'bg-green-500',
          pulse: true,
        };
      case SessionStatus.ERROR:
        return {
          text: 'Error. Please try again.',
          color: 'bg-red-500',
          pulse: false,
        };
      case SessionStatus.DISCONNECTED:
      default:
        return {
          text: 'Press Start to Begin',
          color: 'bg-gray-400',
          pulse: false,
        };
    }
  };

  const { text, color, pulse } = getStatusInfo();

  return (
    <div className="flex items-center justify-center space-x-3">
      <div className="relative flex items-center justify-center">
        <div className={`w-3 h-3 rounded-full ${color}`} />
        {pulse && (
          <div className={`absolute w-3 h-3 rounded-full ${color} animate-ping`} />
        )}
      </div>
      <span className="text-sm font-medium text-gray-600 dark:text-gray-300">{text}</span>
    </div>
  );
};
