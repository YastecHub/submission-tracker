import { useState, type FormEvent } from 'react';
import axios from 'axios';
import { useToast } from '../../../context/ToastContext';
import type { UserRole } from '../../../types';
import { createStaffAccount } from '../api/auth';
import { ROLE_LABELS } from '../model/capabilities';

/** The electoral committee is added from the Elections page. */
const ROLES: UserRole[] = ['media_head', 'cr', 'acr', 'fin_sec', 'dev'];
const EMPTY = { name: '', email: '', password: '', role: 'media_head' as UserRole };
const labelClass = 'block text-xs font-medium text-muted mb-1.5 uppercase tracking-wider';

/** For the developer: give someone a class rep account. */
export default function AddStaffForm() {
  const { toast } = useToast();
  const [form, setForm] = useState(EMPTY);
  const [visible, setVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      const account = await createStaffAccount({ ...form, name: form.name.trim(), email: form.email.trim() });
      setForm(EMPTY);
      setVisible(false);
      toast(`${account.name} can now sign in.`, 'success');
    } catch (caught) {
      setError((axios.isAxiosError(caught) && (caught.response?.data as { error?: string } | undefined)?.error) || 'The account could not be created. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="card-base p-4 sm:p-6 mt-5">
      <h2 className="text-base font-semibold">Add a team member</h2>
      <p className="text-sm text-muted mt-1 mb-4">Every title here has the same rights, including taking money out of the ledger. Only a developer can add accounts and set up elections.</p>
      {error && <div role="alert" className="alert-danger mb-4">{error}</div>}
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="staff-name" className={labelClass}>Full name</label>
          <input id="staff-name" required maxLength={120} autoComplete="off" className="input-base" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>
        <div>
          <label htmlFor="staff-role" className={labelClass}>Title</label>
          <select id="staff-role" className="input-base" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}>
            {ROLES.map((role) => <option key={role} value={role}>{ROLE_LABELS[role]}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="staff-email" className={labelClass}>Email address</label>
          <input id="staff-email" type="email" required autoComplete="off" className="input-base" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div>
          <label htmlFor="staff-password" className={labelClass}>First password</label>
          <div className="flex gap-2">
            <input id="staff-password" type={visible ? 'text' : 'password'} required minLength={8} autoComplete="new-password" className="input-base flex-1" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            <button type="button" className="btn-secondary !py-2 text-sm" aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? 'Hide' : 'Show'}</button>
          </div>
          <p className="text-xs text-dim mt-1">At least 8 characters. They can change it from their own profile page.</p>
        </div>
        <button type="submit" disabled={saving} className="btn-primary w-full sm:w-auto">{saving ? 'Adding…' : 'Add account'}</button>
      </form>
    </div>
  );
}
