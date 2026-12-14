'use client';
import { useState } from 'react';
import dayjs from 'dayjs';
import { Copy, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input, LabelInput } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Spinner } from '@/components/ui/spinner';
import { ATTACHMENT_ACCEPT, MAX_ATTACHMENT_BYTES } from '@/components/shop/order-chat';
import { formatPrice } from '@/lib/utils';
import type { ManualPayment, OrderStatus } from '@/types/order';

type Props = {
    payment: ManualPayment;
    status: OrderStatus;
    onSubmit: (file: File, note: string) => Promise<boolean>;
    submitting: boolean;
};

const STATUS_TEXT: Record<string, string> = {
    awaiting_transfer: 'Waiting for your transfer receipt.',
    proof_submitted: 'Receipt received. We are checking your transfer, usually within a few hours.',
    proof_declined: 'We could not verify your receipt. Please upload a new one.',
    approved: 'Transfer verified. Thank you!',
};

const copy = (text: string) =>
    navigator.clipboard.writeText(text).then(
        () => toast.success('Copied'),
        () => toast.error('Could not copy'),
    );

/** Bank transfer instructions and receipt upload, while payments are verified by hand. */
export default function ManualPaymentPanel({ payment, status, onSubmit, submitting }: Readonly<Props>) {
    const [file, setFile] = useState<File>();
    const [note, setNote] = useState('');
    const [inputKey, setInputKey] = useState(0);
    const pending = status === 'PENDING_PAYMENT';
    const submitted = payment.status === 'proof_submitted';

    const pick = (picked?: File) => {
        if (picked && picked.size > MAX_ATTACHMENT_BYTES) {
            toast.error('File is larger than 5 MB');
            setFile(undefined);
            setInputKey((k) => k + 1);
            return;
        }
        setFile(picked);
    };

    const submit = async () => {
        if (!file) return;
        if (await onSubmit(file, note)) {
            setFile(undefined);
            setNote('');
            setInputKey((k) => k + 1);
        }
    };

    return (
        <section className="border border-black p-5 space-y-5">
            <div>
                <p className="text-xs font-bold uppercase tracking-widest">Payment · Bank Transfer</p>
                <p className="mt-2 text-sm">{payment.status ? STATUS_TEXT[payment.status] : null}</p>
                {payment.status === 'proof_declined' && payment.review_note && (
                    <p className="mt-1 text-sm">
                        Reason: <b>{payment.review_note}</b>
                    </p>
                )}
                {pending && payment.due_at && !submitted && (
                    <p className="mt-1 text-sm">
                        Transfer and upload your receipt before{' '}
                        <b>{dayjs(payment.due_at).format('DD MMM YYYY, HH:mm')}</b>, or the order expires.
                    </p>
                )}
            </div>

            {pending && payment.accounts.length > 0 && (
                <div className="divide-y divide-black/10 border-y border-black/10">
                    {payment.accounts.map((a) => (
                        <div key={`${a.provider}-${a.number}`} className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                            <div>
                                <p className="font-bold">{a.provider}</p>
                                <button
                                    type="button"
                                    onClick={() => copy(a.number)}
                                    className="inline-flex items-center gap-1 font-mono"
                                >
                                    {a.number} <Copy className="size-3" />
                                </button>
                                <p className="text-xs text-muted-foreground">{a.holder}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => copy(String(a.currency === 'USD' ? a.amount / 100 : a.amount))}
                                className="text-right"
                            >
                                <p className="text-xs text-muted-foreground">Exact amount</p>
                                <p className="inline-flex items-center gap-1 font-bold">
                                    {formatPrice(a.amount, a.currency)} <Copy className="size-3" />
                                </p>
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {payment.proof_url && (
                <p className="text-sm">
                    Your receipt:{' '}
                    <a href={payment.proof_url} target="_blank" rel="noreferrer" className="font-bold underline">
                        view
                    </a>
                    {payment.proof_submitted_at && (
                        <span className="text-muted-foreground">
                            {' '}
                            · sent {dayjs(payment.proof_submitted_at).format('DD MMM, HH:mm')}
                        </span>
                    )}
                </p>
            )}

            {pending && (
                <div className="space-y-3">
                    <div className="space-y-1.5">
                        <LabelInput required>{payment.proof_url ? 'Replace receipt' : 'Upload receipt'}</LabelInput>
                        <Input
                            key={inputKey}
                            type="file"
                            accept={ATTACHMENT_ACCEPT}
                            onChange={(e) => pick(e.target.files?.[0])}
                            className="rounded-none"
                        />
                        <p className="text-xs text-muted-foreground">Screenshot or PDF of the transfer, up to 5 MB.</p>
                    </div>
                    <div className="space-y-1.5">
                        <LabelInput>Note (optional)</LabelInput>
                        <Textarea
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            maxLength={500}
                            placeholder="Sender name, bank, transfer time..."
                            className="rounded-none min-h-16"
                        />
                    </div>
                    <Button
                        variant="primary"
                        onClick={submit}
                        disabled={!file || submitting}
                        className="rounded-none text-xs font-bold tracking-widest uppercase"
                    >
                        {submitting ? <Spinner /> : <><Upload /> Send Receipt</>}
                    </Button>
                </div>
            )}
        </section>
    );
}
