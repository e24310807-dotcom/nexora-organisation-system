import { useState } from 'react'
import { api } from '../lib/api'
import './RecordDialog.css'

export default function RecordDialog({ title, resource, fields, onClose, onSaved }) {
  const [values, setValues] = useState(Object.fromEntries(fields.map((field) => [field.name, field.defaultValue || ''])))
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const submit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await api(resource, { method: 'POST', body: values })
      await onSaved()
      onClose()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }
  return (
    <div className="record-dialog-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <form className="record-dialog" onSubmit={submit}>
        <header><h2>{title}</h2><button type="button" onClick={onClose} aria-label="Close dialog">×</button></header>
        {error && <p className="record-dialog-error" role="alert">{error}</p>}
        <div className="record-dialog-fields">
          {fields.map((field) => (
            <label key={field.name}>{field.label}
              {field.options ? (
                <select required={field.required} value={values[field.name]} onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))}>
                  {field.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              ) : field.multiline ? (
                <textarea required={field.required} rows="3" value={values[field.name]} onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))} />
              ) : (
                <input required={field.required} type={field.type || 'text'} value={values[field.name]} onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))} />
              )}
            </label>
          ))}
        </div>
        <footer><button type="button" className="record-cancel" onClick={onClose}>Cancel</button><button type="submit" className="record-save" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button></footer>
      </form>
    </div>
  )
}
