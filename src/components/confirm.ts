import { create } from 'zustand';

export interface Question {
  title: string;
  body: string;
  /** What the confirming button says. */
  action: string;
  answer: (yes: boolean) => void;
}

export const useQuestion = create<{ question: Question | null }>()(() => ({ question: null }));

/** Ask before something that can't be undone. */
export function askConfirm(question: Omit<Question, 'answer'>): Promise<boolean> {
  return new Promise((resolve) => {
    const answer = (yes: boolean) => {
      useQuestion.setState({ question: null });
      resolve(yes);
    };
    useQuestion.setState({ question: { ...question, answer } });
  });
}
