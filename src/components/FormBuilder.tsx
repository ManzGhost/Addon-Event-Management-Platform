import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Loader2, Plus, Save, Trash2 } from 'lucide-react';
import { ApiError, apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { FormField, FormFieldType, RegistrationFormDocument } from '../types/eventhub';

const FIELD_TYPES: Array<{ value: FormFieldType; label: string }> = [
  { value: 'short_text', label: 'Short Text' },
  { value: 'long_text', label: 'Long Text' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'number', label: 'Number' },
  { value: 'dropdown', label: 'Dropdown' },
  { value: 'radio', label: 'Radio Buttons' },
  { value: 'checkbox', label: 'Checkboxes' },
  { value: 'date', label: 'Date' },
  { value: 'file', label: 'File Upload (Bonus)' },
];

const SUGGESTED_PRESETS: Array<Omit<FormField, 'id' | 'order'>> = [
  { key: 'fullName', label: 'Full Name', type: 'short_text', placeholder: 'Your full name', required: true },
  { key: 'email', label: 'Email', type: 'email', placeholder: 'you@example.com', required: true },
  { key: 'phone', label: 'Phone', type: 'phone', placeholder: '+91 98765 43210', required: true },
  { key: 'college', label: 'College / University', type: 'short_text', placeholder: 'University name', required: false },
  { key: 'course', label: 'Course / Branch', type: 'short_text', placeholder: 'B.Tech CSE', required: false },
  { key: 'yearOfStudy', label: 'Year of Study', type: 'dropdown', required: false, options: ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Postgraduate'] },
  { key: 'company', label: 'Company', type: 'short_text', placeholder: 'Company name', required: false },
  { key: 'designation', label: 'Designation', type: 'short_text', placeholder: 'Software Engineer', required: false },
  { key: 'age', label: 'Age', type: 'number', min: 13, max: 100, required: false },
  { key: 'gender', label: 'Gender', type: 'radio', required: false, options: ['Female', 'Male', 'Non-binary', 'Prefer not to say'] },
  { key: 'address', label: 'Address', type: 'long_text', placeholder: 'City, State', required: false },
];

export default function FormBuilder({ eventId }: { eventId: string }) {
  const { pushToast } = useAuth();
  const [fields, setFields] = useState<FormField[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest<{ form: RegistrationFormDocument }>(`/events/${eventId}/registration-form`, { auth: 'org' })
      .then((data) => {
        if (active) setFields(data.form.fields || []);
      })
      .catch((err) => pushToast('error', err instanceof Error ? err.message : 'Unable to load form.'))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [eventId]);

  function addPresetField(preset: Omit<FormField, 'id' | 'order'>) {
    if (fields.some((f) => f.key === preset.key)) {
      pushToast('info', `"${preset.label}" is already on this registration form.`);
      return;
    }
    setFields((prev) => [
      ...prev,
      {
        ...preset,
        id: `f-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        order: prev.length,
      },
    ]);
  }

  function addCustomField() {
    const idx = fields.length + 1;
    setFields((prev) => [
      ...prev,
      {
        id: `f-${Date.now()}`,
        key: `custom_field_${idx}`,
        label: `Custom Field ${idx}`,
        type: 'short_text',
        placeholder: '',
        required: false,
        order: prev.length,
      },
    ]);
  }

  function updateField(id: string, patch: Partial<FormField>) {
    setFields((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  }

  function moveField(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= fields.length) return;
    setFields((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return copy.map((f, i) => ({ ...f, order: i }));
    });
  }

  function removeField(id: string) {
    setFields((prev) => prev.filter((f) => f.id !== id).map((f, i) => ({ ...f, order: i })));
  }

  async function handleSave() {
    if (fields.length === 0) {
      pushToast('error', 'Add at least one field before saving.');
      return;
    }
    setSaving(true);
    try {
      const data = await apiRequest<{ form: RegistrationFormDocument }>(`/events/${eventId}/registration-form`, {
        method: 'PUT',
        auth: 'org',
        body: { fields: fields.map((f, i) => ({ ...f, order: i })) },
      });
      setFields(data.form.fields);
      pushToast('success', 'Dynamic registration form saved. Public visitors will see these fields immediately.');
    } catch (err) {
      pushToast('error', err instanceof ApiError ? err.message : 'Unable to save registration form.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl h-72 animate-pulse" />;
  }

  const inputCls =
    'w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500';
  const numInputCls =
    'w-full px-3 py-1.5 text-sm font-mono bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500';
  const labelCls = 'block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1';
  const previewInputCls =
    'w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-200 dark:border-slate-700 rounded-lg';

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">Dynamic Registration Form Builder</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Configure participant questions, validation rules, and options. Automatically rendered on the public registration page.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={addCustomField}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Custom Field
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-50 whitespace-nowrap"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Saving...' : 'Save Form'}
          </button>
        </div>
      </div>

      {/* Suggested Preset Fields */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">Quick-Add Suggested Fields</p>
        <div className="flex flex-wrap gap-2">
          {SUGGESTED_PRESETS.map((preset) => {
            const exists = fields.some((f) => f.key === preset.key);
            return (
              <button
                key={preset.key}
                type="button"
                disabled={exists}
                onClick={() => addPresetField(preset)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                  exists
                    ? 'bg-slate-50 dark:bg-slate-800/60 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-800 cursor-default'
                    : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 hover:text-indigo-700 dark:hover:text-indigo-300'
                }`}
              >
                + {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Field Config List */}
        <div className="lg:col-span-7 space-y-3">
          {fields.map((field, idx) => {
            const needsOptions = field.type === 'dropdown' || field.type === 'radio' || field.type === 'checkbox';
            const supportsLength = field.type === 'short_text' || field.type === 'long_text';
            const supportsRange = field.type === 'number';

            return (
              <div key={field.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-slate-400 dark:text-slate-500">Field {idx + 1}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveField(idx, -1)}
                      className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-30"
                      title="Move up"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === fields.length - 1}
                      onClick={() => moveField(idx, 1)}
                      className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-30"
                      title="Move down"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeField(field.id)}
                      className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                      title="Remove field"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls}>Field Label</label>
                    <input
                      type="text"
                      value={field.label}
                      onChange={(e) => updateField(field.id, { label: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Input Type</label>
                    <select
                      value={field.type}
                      onChange={(e) => {
                        const nextType = e.target.value as FormFieldType;
                        updateField(field.id, {
                          type: nextType,
                          options:
                            nextType === 'dropdown' || nextType === 'radio' || nextType === 'checkbox'
                              ? field.options?.length
                                ? field.options
                                : ['Option 1', 'Option 2']
                              : undefined,
                        });
                      }}
                      className={inputCls}
                    >
                      {FIELD_TYPES.map((ft) => (
                        <option key={ft.value} value={ft.value}>
                          {ft.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                  <div>
                    <label className={labelCls}>Placeholder</label>
                    <input
                      type="text"
                      value={field.placeholder || ''}
                      onChange={(e) => updateField(field.id, { placeholder: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 mt-4 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={field.required}
                      onChange={(e) => updateField(field.id, { required: e.target.checked })}
                      className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-indigo-600"
                    />
                    Mandatory field
                  </label>
                </div>

                {needsOptions && (
                  <div>
                    <label className={labelCls}>
                      Options (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={(field.options || []).join(', ')}
                      onChange={(e) =>
                        updateField(field.id, {
                          options: e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      placeholder="Option A, Option B, Option C"
                      className={inputCls}
                    />
                  </div>
                )}

                {supportsLength && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelCls}>Min Length (optional)</label>
                      <input
                        type="number"
                        min={0}
                        value={field.minLength ?? ''}
                        onChange={(e) =>
                          updateField(field.id, {
                            minLength: e.target.value ? Number(e.target.value) : undefined,
                          })
                        }
                        className={numInputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Max Length (optional)</label>
                      <input
                        type="number"
                        min={1}
                        value={field.maxLength ?? ''}
                        onChange={(e) =>
                          updateField(field.id, {
                            maxLength: e.target.value ? Number(e.target.value) : undefined,
                          })
                        }
                        className={numInputCls}
                      />
                    </div>
                  </div>
                )}

                {supportsRange && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelCls}>Minimum Value</label>
                      <input
                        type="number"
                        value={field.min ?? ''}
                        onChange={(e) =>
                          updateField(field.id, { min: e.target.value !== '' ? Number(e.target.value) : undefined })
                        }
                        className={numInputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Maximum Value</label>
                      <input
                        type="number"
                        value={field.max ?? ''}
                        onChange={(e) =>
                          updateField(field.id, { max: e.target.value !== '' ? Number(e.target.value) : undefined })
                        }
                        className={numInputCls}
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Live Form Preview */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sticky top-24">
          <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-400 mb-1">Live Visitor Form Preview</p>
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">Attendee Registration</h3>
          <div className="mt-5 space-y-4">
            {fields.map((field) => (
              <div key={field.id}>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {field.label} {field.required && <span className="text-red-500">*</span>}
                </label>
                {field.type === 'long_text' ? (
                  <textarea
                    disabled
                    rows={2}
                    placeholder={field.placeholder}
                    className={previewInputCls}
                  />
                ) : field.type === 'dropdown' ? (
                  <select disabled className={previewInputCls}>
                    <option>Select {field.label}...</option>
                    {(field.options || []).map((opt) => (
                      <option key={opt}>{opt}</option>
                    ))}
                  </select>
                ) : field.type === 'radio' ? (
                  <div className="flex flex-wrap gap-3 pt-1">
                    {(field.options || []).map((opt) => (
                      <span key={opt} className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                        <input type="radio" disabled /> {opt}
                      </span>
                    ))}
                  </div>
                ) : field.type === 'checkbox' ? (
                  <div className="flex flex-wrap gap-3 pt-1">
                    {(field.options || []).map((opt) => (
                      <span key={opt} className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                        <input type="checkbox" disabled /> {opt}
                      </span>
                    ))}
                  </div>
                ) : field.type === 'file' ? (
                  <div className="px-3 py-2 text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/60 border border-dashed border-slate-300 dark:border-slate-700 rounded-lg">
                    File upload (PDF, PNG, JPG up to 4 MB)
                  </div>
                ) : (
                  <input
                    disabled
                    type={field.type === 'short_text' ? 'text' : field.type === 'phone' ? 'tel' : field.type}
                    placeholder={field.placeholder}
                    className={previewInputCls}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
