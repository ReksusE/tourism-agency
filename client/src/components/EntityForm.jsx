import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { resourceApi } from '../api/resources';
import { parseError } from '../api/http';
import { notify } from '../store/notifySlice';
import useFetch from '../utils/useFetch';
import Photo from './Photo';
import SourceSelect from './SourceSelect';

const initialValues = (fields, source) =>
  Object.fromEntries(fields.map((f) => [f.name, source ? (source[f.name] ?? '') : (f.default ?? '')].map((v, i) => (i ? String(v) : v))));

const toBody = (fields, values) =>
  Object.fromEntries(
    fields.map((f) => {
      const raw = String(values[f.name] ?? '').trim();
      if (raw === '') return [f.name, null];
      if (f.type === 'number' || f.numeric) return [f.name, Number(raw.replace(',', '.'))];
      return [f.name, raw];
    })
  );

// Универсальная форма добавления / редактирования с клиентской валидацией
export default function EntityForm({ config }) {
  const { resource, basePath, title, fields } = config;
  const { id } = useParams();
  const isEdit = !!id;
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const api = useMemo(() => resourceApi(resource), [resource]);
  const [saving, setSaving] = useState(false);

  // при редактировании запись берётся напрямую с сервера
  const { data: current, loading: currentLoading, error: currentError } = useFetch(() => api.get(id), [api, id], {
    enabled: isEdit,
    notifyError: false,
  });

  const [values, setValues] = useState(() => initialValues(fields));
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  useEffect(() => {
    if (isEdit && current && String(current.id) === String(id)) setValues(initialValues(fields, current));
    if (!isEdit) setValues(initialValues(fields));
  }, [current, id, isEdit, fields]);

  const validateField = (f, vals) => (f.validate ? f.validate(vals[f.name], vals) : null);

  const change = (f, value) => {
    const next = { ...values, [f.name]: value };
    setValues(next);
    if (touched[f.name] || errors[f.name]) setErrors((e) => ({ ...e, [f.name]: validateField(f, next) }));
  };
  const blur = (f) => {
    setTouched((t) => ({ ...t, [f.name]: true }));
    setErrors((e) => ({ ...e, [f.name]: validateField(f, values) }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const nextErrors = Object.fromEntries(fields.map((f) => [f.name, validateField(f, values)]));
    setErrors(nextErrors);
    setTouched(Object.fromEntries(fields.map((f) => [f.name, true])));
    if (Object.values(nextErrors).some(Boolean)) return;

    const body = toBody(fields, values);
    setSaving(true);
    try {
      const { data } = isEdit ? await api.update(id, body) : await api.create(body);
      dispatch(notify('success', isEdit ? 'Изменения сохранены' : 'Запись добавлена'));
      navigate(`${basePath}/${data.id}`);
    } catch (err) {
      const e2 = parseError(err);
      if (e2.errors.length) {
        // ошибки валидации с сервера привязываем к полям
        const srv = {};
        e2.errors.forEach((er) => {
          if (er.field) srv[er.field] = er.message;
        });
        setErrors((prev) => ({ ...prev, ...srv }));
      } else {
        dispatch(notify('error', e2.message));
      }
    } finally {
      setSaving(false);
    }
  };

  if (isEdit && currentLoading) return <div className="loader">Загрузка…</div>;
  if (isEdit && currentError) {
    return (
      <div className="card empty-state">
        <h2>{currentError.status === 404 ? 'Запись не найдена' : 'Ошибка загрузки'}</h2>
        <p className="muted">{currentError.message}</p>
        <Link className="btn" to={basePath}>К списку</Link>
      </div>
    );
  }

  return (
    <section>
      <div className="page-head">
        <h1>{isEdit ? `Изменение: ${title.toLowerCase()}` : `Добавление: ${title.toLowerCase()}`}</h1>
      </div>
      <form className="card form" onSubmit={submit} noValidate>
        {fields.map((f) => {
          const err = errors[f.name];
          const common = {
            id: `f-${f.name}`,
            value: values[f.name] ?? '',
            onChange: (e) => change(f, e.target.value),
            onBlur: () => blur(f),
            className: err ? 'invalid' : '',
            'aria-invalid': !!err,
          };
          return (
            <div className="field" key={f.name}>
              <label htmlFor={`f-${f.name}`}>
                {f.label}
                {f.validate && f.validate('', {}) ? <span className="req"> *</span> : null}
              </label>
              {f.type === 'textarea' ? (
                <textarea rows={4} {...common} />
              ) : f.type === 'select' ? (
                <SourceSelect options={f.options} source={f.source} labelOf={f.labelOf} placeholder="— выберите —" {...common} />
              ) : (
                <input
                  type={f.type === 'url' ? 'text' : f.type}
                  inputMode={f.type === 'number' ? 'decimal' : undefined}
                  step={f.step}
                  max={f.max}
                  placeholder={f.hint}
                  {...common}
                />
              )}
              {err && <div className="error-text">{err}</div>}
              {f.preview && values[f.name] && !err && <Photo className="form-preview" src={values[f.name]} alt="Предпросмотр" />}
            </div>
          );
        })}
        <div className="form-actions">
          <button className="btn btn-primary" type="submit" disabled={saving}>
            {saving ? 'Сохранение…' : isEdit ? 'Сохранить' : 'Добавить'}
          </button>
          <Link className="btn" to={isEdit ? `${basePath}/${id}` : basePath}>Отмена</Link>
        </div>
      </form>
    </section>
  );
}
