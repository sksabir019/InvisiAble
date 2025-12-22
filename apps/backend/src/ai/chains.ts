// LangChain chains for structured AI interactions
// This file can be used for more complex chain-based workflows in the future

import { getLLM } from './llm';

export function createExplanationChain() {
  const llm = getLLM();
  return llm;
}

export function createFixChain() {
  const llm = getLLM();
  return llm;
}

