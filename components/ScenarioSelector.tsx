
import React from 'react';
import { SCENARIOS } from '../constants';
import type { Scenario } from '../types';

interface ScenarioSelectorProps {
  onSelectScenario: (scenario: Scenario) => void;
  disabled: boolean;
}

const ScenarioCard: React.FC<{ scenario: Scenario; onClick: () => void; disabled: boolean; }> = ({ scenario, onClick, disabled }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className={`
      flex flex-col items-center justify-center text-center p-4 sm:p-6 
      border-2 rounded-xl shadow-sm transition-all duration-200
      ${disabled 
        ? 'bg-gray-100 dark:bg-gray-800 border-gray-200 dark:border-gray-700 cursor-not-allowed' 
        : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 hover:border-blue-500 hover:shadow-lg dark:hover:border-blue-400'
      }
    `}
  >
    <div className="text-4xl sm:text-5xl mb-3">{scenario.emoji}</div>
    <h3 className={`font-semibold text-sm sm:text-base ${disabled ? 'text-gray-400 dark:text-gray-500' : 'text-gray-800 dark:text-gray-200'}`}>
      {scenario.title}
    </h3>
  </button>
);

export const ScenarioSelector: React.FC<ScenarioSelectorProps> = ({ onSelectScenario, disabled }) => {
  return (
    <div className="w-full max-w-4xl mx-auto p-4 sm:p-6">
      <h2 className="text-2xl sm:text-3xl font-bold text-center text-gray-800 dark:text-white mb-6">
        Choose a Conversation Scenario
      </h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-6">
        {SCENARIOS.map((scenario) => (
          <ScenarioCard
            key={scenario.id}
            scenario={scenario}
            onClick={() => onSelectScenario(scenario)}
            disabled={disabled}
          />
        ))}
      </div>
    </div>
  );
};
