import { useState } from 'react';
import Modal from './Modal.jsx';
import { reportIssue } from '../../services/store.js';

export default function IssueModal({ open, onClose, user, donationId }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [err, setErr] = useState('');

  function submit(e) {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setErr('Please enter a short summary and details.');
      return;
    }
    reportIssue(user, { donationId, title, description });
    setTitle('');
    setDescription('');
    setErr('');
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title={`Report an issue${donationId ? ` (${donationId})` : ''}`}>
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm">
          <span className="font-medium text-ink">Issue summary</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Pickup address unreachable or item mismatch"
            className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm"
          />
        </label>
        <label className="block text-sm">
          <span className="font-medium text-ink">Details</span>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what happened so an admin can help."
            className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm"
          />
        </label>
        {err && <p className="text-xs text-ember-600">{err}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
          <button type="submit" className="btn-primary">Submit report</button>
        </div>
      </form>
    </Modal>
  );
}
