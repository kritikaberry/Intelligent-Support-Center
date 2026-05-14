import { useEffect } from 'react';

export interface Toast {
  id: string;
  title: string;
  body: string;
  urgent?: boolean;
}

interface Props {
  toasts: Toast[];
  onDismiss: (id: string) => void;
}

export function ToastStack({ toasts, onDismiss }: Props) {
  useEffect(() => {
    const timers = toasts.map(t =>
      window.setTimeout(() => onDismiss(t.id), 5000)
    );
    return () => timers.forEach(window.clearTimeout);
  }, [toasts, onDismiss]);

  return (
    <div className="toast-stack">
      {toasts.map(t => (
        <div key={t.id} className={`toast ${t.urgent ? 'urgent' : ''}`} onClick={() => onDismiss(t.id)}>
          <div className="title">{t.title}</div>
          <div className="body">{t.body}</div>
        </div>
      ))}
    </div>
  );
}
