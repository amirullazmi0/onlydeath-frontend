'use client';
import { useEffect, useRef, useState } from 'react';
import dayjs from 'dayjs';
import { Paperclip, Send, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';
import type { OrderMessage } from '@/types/order';

export const ATTACHMENT_ACCEPT = 'application/pdf,image/jpeg,image/png,image/webp';
export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;

type Props = {
    messages: OrderMessage[];
    /** Whose side of the thread is on the right */
    viewer: 'BUYER' | 'ADMIN';
    /** Resolves true once sent, so the input can be cleared */
    onSend: (body: string, file?: File) => Promise<boolean>;
    sending: boolean;
    loading?: boolean;
    emptyText?: string;
};

const isImage = (url: string) => /\.(jpe?g|png|webp)(\?|$)/i.test(url);

/** One order's message thread, newest at the bottom. */
export default function OrderChat({ messages, viewer, onSend, sending, loading, emptyText }: Readonly<Props>) {
    const [body, setBody] = useState('');
    const [file, setFile] = useState<File>();
    const [fileError, setFileError] = useState('');
    const fileInput = useRef<HTMLInputElement>(null);
    const bottom = useRef<HTMLDivElement>(null);

    useEffect(() => {
        bottom.current?.scrollIntoView({ block: 'nearest' });
    }, [messages.length]);

    const pickFile = (picked?: File) => {
        setFileError('');
        if (picked && picked.size > MAX_ATTACHMENT_BYTES) {
            setFileError('File is larger than 5 MB');
            clearFile();
            return;
        }
        setFile(picked);
    };

    const clearFile = () => {
        setFile(undefined);
        if (fileInput.current) fileInput.current.value = '';
    };

    const submit = async () => {
        if (sending || (!body.trim() && !file)) return;
        if (await onSend(body.trim(), file)) {
            setBody('');
            clearFile();
        }
    };

    return (
        <div className="border border-black">
            <div className="max-h-96 min-h-32 overflow-y-auto p-4 space-y-3 bg-neutral-50">
                {loading && messages.length === 0 ? (
                    <div className="flex justify-center py-6">
                        <Spinner />
                    </div>
                ) : messages.length === 0 ? (
                    <p className="py-6 text-center text-xs text-muted-foreground">{emptyText ?? 'No messages yet.'}</p>
                ) : (
                    messages.map((m) => {
                        const mine = m.sender === viewer;
                        return (
                            <div key={m.id} className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
                                <div
                                    className={cn(
                                        'max-w-[80%] px-3 py-2 text-sm',
                                        mine ? 'bg-black text-white' : 'bg-white border border-black/15',
                                    )}
                                >
                                    <p className="text-[10px] font-bold uppercase tracking-wider opacity-60">
                                        {m.sender === 'ADMIN' ? 'Store' : 'Buyer'} ·{' '}
                                        {dayjs(m.created_at).format('DD MMM, HH:mm')}
                                    </p>
                                    {m.body && <p className="mt-1 whitespace-pre-wrap wrap-break-word">{m.body}</p>}
                                    {m.attachment_url && (
                                        <a
                                            href={m.attachment_url}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="mt-2 block text-xs underline"
                                        >
                                            {isImage(m.attachment_url) ? (
                                                // eslint-disable-next-line @next/next/no-img-element
                                                <img
                                                    src={m.attachment_url}
                                                    alt="Attachment"
                                                    className="max-h-48 border border-black/10"
                                                />
                                            ) : (
                                                'Open attachment'
                                            )}
                                        </a>
                                    )}
                                </div>
                            </div>
                        );
                    })
                )}
                <div ref={bottom} />
            </div>

            <div className="border-t border-black p-3 space-y-2">
                <Textarea
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) submit();
                    }}
                    maxLength={2000}
                    placeholder="Write a message..."
                    className="rounded-none min-h-16"
                />
                {file && (
                    <div className="flex items-center gap-2 text-xs">
                        <Paperclip className="size-3" />
                        <span className="truncate">{file.name}</span>
                        <button type="button" onClick={clearFile} aria-label="Remove attachment">
                            <X className="size-3" />
                        </button>
                    </div>
                )}
                {fileError && <p className="text-xs text-destructive">{fileError}</p>}
                <div className="flex items-center justify-between gap-2">
                    <input
                        ref={fileInput}
                        type="file"
                        accept={ATTACHMENT_ACCEPT}
                        className="hidden"
                        onChange={(e) => pickFile(e.target.files?.[0])}
                    />
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => fileInput.current?.click()}
                        disabled={sending}
                        className="rounded-none border-black text-xs font-bold uppercase"
                    >
                        <Paperclip /> Attach
                    </Button>
                    <Button
                        type="button"
                        variant="primary"
                        onClick={submit}
                        disabled={sending || (!body.trim() && !file)}
                        className="rounded-none text-xs font-bold tracking-widest uppercase"
                    >
                        {sending ? <Spinner /> : <><Send /> Send</>}
                    </Button>
                </div>
            </div>
        </div>
    );
}
