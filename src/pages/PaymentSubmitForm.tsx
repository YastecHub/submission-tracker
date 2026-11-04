import { useState, useEffect, FormEvent, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import type { Level } from '../types';
import { CURRENT_CLASS_LEVEL } from '../utils/session';
import { createPaymentReceipt } from '../features/payments/api/receipts';
import { usePublicPaymentEvent } from '../features/payments/hooks/usePublicPaymentEvent';
import { useObjectUrl } from '../hooks/useObjectUrl';
import { useStudentAuth } from '../context/StudentAuthContext';
import { prepareReceiptFile, ReceiptFileError } from '../features/payments/model/receiptFile';

/** Turns a failed upload into something a student can act on. */
function uploadErrorMessage(err: unknown): string {
  if (!axios.isAxiosError(err)) return 'Something went wrong. Please try again.';
  if (err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT') {
    return 'The upload took too long. Check your internet connection and try again.';
  }
  if (!err.response) return "Your receipt didn't upload. Check your internet connection and try again.";
  if (err.response.status === 401) return 'Your sign-in has expired. Sign out, sign in again, then upload your receipt.';
  if (err.response.status === 413) return 'That picture is too large. Take a screenshot of the receipt and upload that instead.';
  return err.response.data?.error ?? 'Something went wrong. Please try again.';
}

const LEVELS: Level[] = ['100L', '200L', '300L', '400L', '500L', 'Postgrad'];

export default function PaymentSubmitForm() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { student, token } = useStudentAuth();

  const eventState = usePublicPaymentEvent(slug!);
  const event = eventState.data;
  const [level, setLevel] = useState<string>(CURRENT_CLASS_LEVEL);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const previewUrl = useObjectUrl(receiptFile);
  const [submitting, setSubmitting] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const submitInFlight = useRef(false);

  useEffect(() => {
    if (event && (event.isClosed || new Date() > new Date(event.deadline) || event.isDeleted)) {
      navigate(`/payment/${slug}/closed`, { replace: true });
    }
  }, [event, slug, navigate]);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setPreviewFailed(false);
    setPreparing(true);
    try {
      setReceiptFile(await prepareReceiptFile(file));
    } catch (err: unknown) {
      setReceiptFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setError(err instanceof ReceiptFileError ? err.message : "We couldn't open that file. Take a screenshot of the receipt and upload the screenshot.");
    } finally {
      setPreparing(false);
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    if (!event || !student || !token || submitInFlight.current) return;
    setError('');

    if (!receiptFile) {
      setError('Please upload your payment receipt.');
      return;
    }

    submitInFlight.current = true;
    setSubmitting(true);
    setProgress(0);
    try {
      const receipt = await createPaymentReceipt({
        eventId: event.id, level: level || undefined, receipt: receiptFile, studentToken: token, onProgress: setProgress,
      });

      navigate(`/payment/${slug}/success?id=${receipt.id}`, {
        state: { receipt, event },
        replace: true,
      });
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response?.status === 409) {
          setError('You have already submitted a receipt for this payment.');
        } else if (err.response?.status === 403) {
          navigate(`/payment/${slug}/closed`, { replace: true });
        } else {
          setError(uploadErrorMessage(err));
        }
      } else {
        setError(uploadErrorMessage(err));
      }
    } finally {
      setProgress(null);
      setSubmitting(false);
      submitInFlight.current = false;
    }
  }

  if (eventState.loading) {
    return (
      <div className="page-base flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-t-transparent border-nx" />
      </div>
    );
  }

  if (eventState.error || !event) return (
    <div className="page-base flex items-center justify-center px-4">
      <div role="alert" className="alert-danger">Unable to load this payment form. <button className="btn-secondary ml-2" onClick={() => void eventState.refresh()}>Try again</button></div>
    </div>
  );

  const deadline = new Date(event.deadline).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const amount = parseFloat(event.amount).toLocaleString('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 0,
  });

  return (
    <div className="page-base flex flex-col items-center px-4 py-10">
      <div className="w-full max-w-md space-y-4 animate-fade-up">
        <Link to="/student/payments" className="btn-ghost !px-0">← All payments</Link>
        <div className="card-base p-4 sm:p-5">
          <span className="badge badge-accent">Payment</span>
          <h1 className="text-xl font-semibold tracking-tight mt-3">{event.title}</h1>
          {event.description && <p className="text-sm text-muted mt-1">{event.description}</p>}
          <p className="text-xs text-dim mt-3">Deadline: {deadline}</p>
        </div>

        <div className="card-base p-4 sm:p-5">
          <h2 className="text-xs font-medium text-muted uppercase tracking-wider mb-3">
            Payment details
          </h2>
          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-dim">Amount</span>
              <span className="font-semibold text-accent text-base">{amount}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-dim">Bank</span>
              <span className="font-medium">{event.bankName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-dim">Account name</span>
              <span className="font-medium">{event.accountName}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-dim">Account number</span>
              <span className="font-mono font-semibold text-base tracking-wider">
                {event.accountNumber}
              </span>
            </div>
          </div>
          <p className="mt-4 text-xs text-muted bg-surface-2 border border-nx rounded-lg px-3 py-2">
            Pay the amount above, then fill in your details and upload your receipt below.
          </p>
        </div>

        <div className="card-base p-4 sm:p-6">
          <h2 className="text-lg font-semibold mb-4">Submit payment receipt</h2>

          {error && <div className="alert-danger mb-4">{error}</div>}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-muted mb-1.5 uppercase tracking-wider">
                Full name <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                required
                value={student?.fullName ?? ''}
                disabled
                autoComplete="name"
                className="input-base"
                placeholder="e.g. Amina Bello"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-muted mb-1.5 uppercase tracking-wider">
                Matric number <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                required
                value={student?.matricNumber ?? ''}
                disabled
                className="input-base uppercase"
                placeholder="e.g. 251100000"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-muted mb-1.5 uppercase tracking-wider">
                Level <span className="text-dim font-normal normal-case">(optional)</span>
              </label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="input-base"
              >
                <option value="">Select level</option>
                {LEVELS.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-muted mb-1.5 uppercase tracking-wider">
                Payment receipt <span className="text-danger">*</span>
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,.heic,.heif,application/pdf,.pdf"
                onChange={(e) => void handleFileChange(e)}
                className="hidden"
              />
              {preparing ? (
                <div role="status" className="w-full border border-dashed border-nx rounded-lg px-4 py-8 text-center bg-surface-2">
                  <span className="inline-block w-5 h-5 border-2 border-t-transparent rounded-full animate-spin border-[color:var(--nx-accent)]" />
                  <p className="text-sm font-medium mt-2">Getting your receipt ready…</p>
                </div>
              ) : previewUrl ? (
                <div className="relative">
                  {previewFailed ? (
                    <div className="w-full rounded-lg border border-nx bg-surface-2 px-4 py-8 text-center">
                      <p className="text-sm font-medium">Receipt ready to upload</p>
                      <p className="text-xs text-dim mt-1 break-all">{receiptFile?.name}</p>
                    </div>
                  ) : (
                    <img
                      src={previewUrl}
                      alt="Receipt preview"
                      onError={() => setPreviewFailed(true)}
                      className="w-full rounded-lg border border-nx object-contain max-h-56 bg-surface-2"
                    />
                  )}
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => { setReceiptFile(null); setPreviewFailed(false); if (fileInputRef.current) fileInputRef.current.value = ''; }}
                    className="absolute top-2 right-2 btn-secondary !text-xs !py-1 !px-2"
                  >
                    Change
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full border border-dashed border-nx rounded-lg px-4 py-8 text-center hover:border-[color:var(--nx-border-hover)] transition-colors bg-surface-2"
                >
                  <p className="text-sm font-medium">Tap to upload receipt</p>
                  <p className="text-xs text-dim mt-1">Photo, screenshot or PDF of your receipt</p>
                </button>
              )}
            </div>

            <button type="submit" disabled={submitting || preparing} className="btn-primary w-full mt-2">
              {submitting ? (progress !== null && progress < 100 ? `Uploading… ${progress}%` : 'Saving…') : 'Submit receipt'}
            </button>
          </form>

          {event.hasTickets && (
            <div className="mt-4 pt-4 border-t border-nx text-center">
              <Link to={`/payment/${slug}/my-tickets`} className="text-xs text-accent hover:underline">
                Already paid? Find your ticket →
              </Link>
            </div>
          )}
        </div>

        <Link to="/transparency" className="card-interactive block p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-surface-2 border border-nx flex items-center justify-center text-accent font-semibold">
              ₦
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium">See class account transparency</p>
              <p className="text-xs text-muted">View the current balance and all transactions</p>
            </div>
          </div>
        </Link>
      </div>
    </div>
  );
}
