import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchLookup } from '../store/lookupsSlice';

// Выпадающий список: либо статические options [{value,label}], либо справочник ресурса (source) из Redux
export default function SourceSelect({ options, source, labelOf = (o) => o.name, placeholder = 'Все', ...rest }) {
  const dispatch = useDispatch();
  const loaded = useSelector((s) => (source ? s.lookups[source] : []));

  useEffect(() => {
    if (!options && source) dispatch(fetchLookup(source));
  }, [dispatch, options, source]);

  const list = options || loaded.map((o) => ({ value: o.id, label: labelOf(o) }));
  return (
    <select {...rest}>
      <option value="">{placeholder}</option>
      {list.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
