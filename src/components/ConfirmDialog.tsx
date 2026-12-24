import { useQuestion } from './confirm';
import { Dialog } from './Dialog';
import { dangerButton, quietButton } from './styles';

export function ConfirmDialog() {
  const question = useQuestion((s) => s.question);
  if (!question) return null;
  return (
    <Dialog title={question.title} onClose={() => question.answer(false)}>
      <p className="text-sm text-ink-300">{question.body}</p>
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" className={quietButton} onClick={() => question.answer(false)}>
          Cancel
        </button>
        <button type="button" className={dangerButton} onClick={() => question.answer(true)}>
          {question.action}
        </button>
      </div>
    </Dialog>
  );
}
