
import { Scenario } from './types';

export const SCENARIOS: Scenario[] = [
  {
    id: 'coffee',
    title: 'Ordering Coffee',
    emoji: '☕',
    prompt: 'You are a barista in a friendly coffee shop. Start the conversation by asking what I would like to order.',
  },
  {
    id: 'restaurant',
    title: 'At a Restaurant',
    emoji: '🍽️',
    prompt: 'You are a server at a restaurant. I am a customer. Begin by greeting me and asking if I\'m ready to order.',
  },
  {
    id: 'airport',
    title: 'At the Airport',
    emoji: '✈️',
    prompt: 'You are an airline check-in agent. I am a passenger checking in for a flight. Start by asking for my passport and booking reference.',
  },
  {
    id: 'small_talk',
    title: 'Small Talk',
    emoji: '👋',
    prompt: 'You are a new colleague meeting me for the first time. Start a friendly conversation by introducing yourself and asking about my weekend.',
  },
  {
    id: 'directions',
    title: 'Asking for Directions',
    emoji: '🗺️',
    prompt: 'I am a tourist who is lost. You are a local resident. Start the conversation by asking if I need help with something.',
  },
  {
    id: 'shopping',
    title: 'Shopping for Clothes',
    emoji: '👕',
    prompt: 'You are a helpful sales assistant in a clothing store. I am a customer looking for a new shirt. Greet me and ask how you can help.',
  },
];
