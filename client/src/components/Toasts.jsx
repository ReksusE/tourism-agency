import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { dismiss } from '../store/notifySlice';

function Toast({ item }) {
  const dispatch = useDispatch();
  useEffect(() => {
    const t = setTimeout(() => dispatch(dismiss(item.id)), item.type === 'error' ? 7000 : 4000);
    return () => clearTimeout(t);
  }, [dispatch, item.id, item.type]);
  return (
    <div className={`toast toast-${item.type}`} role={item.type === 'error' ? 'alert' : 'status'}>
      <span>{item.text}</span>
      <button type="button" aria-label="Закрыть" onClick={() => dispatch(dismiss(item.id))}>×</button>
    </div>
  );
}

export default function Toasts() {
  const items = useSelector((s) => s.notify.items);
  return (
    <div className="toasts">
      {items.map((n) => (
        <Toast key={n.id} item={n} />
      ))}
    </div>
  );
}
