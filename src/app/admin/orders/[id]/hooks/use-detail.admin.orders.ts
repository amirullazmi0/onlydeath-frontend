import { useEffect, useState } from 'react';
import useQueryApiRequest from '@/hooks/react-query/useQueryApiRequest';
import useMutationApiRequest from '@/hooks/react-query/useMutationApiRequest';
import type { GlobalApiResponse } from '@/types/api/responses';
import type { ManualShipRequest, Order, OrderMessage, StoreConfigResponse } from '@/types/order';
import type { UploadResponse } from '@/types/product';

export type OrderAction = 'confirm' | 'ship' | 'deliver' | 'reject' | 'approve-payment' | 'decline-payment';

export default function useDetailAdminOrder(id: string) {
    const [action, setAction] = useState<OrderAction | null>(null);
    const [rejectReason, setRejectReason] = useState('');
    const [declineReason, setDeclineReason] = useState('');
    const [paymentReference, setPaymentReference] = useState('');
    const [shipForm, setShipForm] = useState<ManualShipRequest>({
        courier_name: '',
        tracking_number: '',
        tracking_url: '',
        shipping_document_url: '',
    });

    const { data, isLoading } = useQueryApiRequest<GlobalApiResponse<Order>>({
        key: 'order-by-id',
        params: { id },
    });

    const params = { id };
    const close = { onSuccess: () => setAction(null) };
    const confirmM = useMutationApiRequest<GlobalApiResponse<Order>, void>({ key: 'confirm-order', params, options: close });
    const shipM = useMutationApiRequest<GlobalApiResponse<Order>, ManualShipRequest>({ key: 'ship-order', params, options: close });
    const deliverM = useMutationApiRequest<GlobalApiResponse<Order>, void>({ key: 'deliver-order', params, options: close });
    const rejectM = useMutationApiRequest<GlobalApiResponse<Order>, { reason: string }>({
        key: 'reject-order',
        params,
        options: close,
    });

    const approveM = useMutationApiRequest<
        GlobalApiResponse<Order>,
        { reference?: string; seen_proof_url: string | null }
    >({
        key: 'approve-payment',
        params,
        options: close,
    });
    const declineM = useMutationApiRequest<GlobalApiResponse<Order>, { reason: string; seen_proof_url: string | null }>({
        key: 'decline-payment',
        params,
        options: close,
    });

    const storeConfig = useQueryApiRequest<GlobalApiResponse<StoreConfigResponse>>({
        key: 'store-config',
        options: { staleTime: 5 * 60_000 },
    });

    // ---- Chat ----
    const messagesQuery = useQueryApiRequest<GlobalApiResponse<OrderMessage[]>>({
        key: 'admin-order-messages',
        params: { id },
        options: { refetchInterval: 10_000 },
        config: { errorNotification: false },
    });
    const messages = messagesQuery.data?.data ?? [];
    const sendM = useMutationApiRequest<GlobalApiResponse<OrderMessage[]>, FormData>({
        key: 'send-admin-message',
        params,
        config: { showLoading: false, successNotification: false, errorNotification: true },
    });
    const readM = useMutationApiRequest<GlobalApiResponse<{ marked: number }>, { ids: string[] }>({
        key: 'read-admin-messages',
        params,
        config: { showLoading: false, successNotification: false, errorNotification: false },
    });

    // Marked read only once unread buyer messages are on screen, and only while the tab is visible
    const unreadIds = messages.filter((m) => m.sender === 'BUYER' && !m.read_at).map((m) => m.id).join(',');
    const markRead = readM.mutate;
    useEffect(() => {
        if (!unreadIds) return;
        const mark = () => {
            if (document.visibilityState === 'visible') markRead({ ids: unreadIds.split(',') });
        };
        mark();
        document.addEventListener('visibilitychange', mark);
        return () => document.removeEventListener('visibilitychange', mark);
    }, [unreadIds, markRead]);

    const sendMessage = async (text: string, file?: File) => {
        const body = new FormData();
        if (text) body.append('body', text);
        if (file) body.append('file', file);
        try {
            await sendM.mutateAsync(body);
            await messagesQuery.refetch();
            return true;
        } catch {
            return false;
        }
    };

    const uploadM = useMutationApiRequest<GlobalApiResponse<UploadResponse>, FormData>({
        key: 'upload-document',
        options: {
            onSuccess: (res) =>
                setShipForm((form) => ({ ...form, shipping_document_url: res?.data.url ?? '' })),
        },
    });

    const uploadDocument = (file?: File) => {
        if (!file) return;
        const body = new FormData();
        body.append('file', file);
        uploadM.mutate(body);
    };

    const order = data?.data;
    // Typed in by the admin unless Biteship books the pickup
    const shippingMode = storeConfig.data?.data.shipping_mode;
    const manualShipping = order?.shippingType === 'INTERNATIONAL' || shippingMode === 'manual';
    // Domestic orders wait for the mode, or the dialog could ask for a tracking number Biteship would replace
    const shipReady = order?.shippingType === 'INTERNATIONAL' || !!shippingMode;

    const submit = () => {
        if (action === 'confirm') confirmM.mutate();
        if (action === 'deliver') deliverM.mutate();
        if (action === 'reject') rejectM.mutate({ reason: rejectReason.trim() });
        // The receipt on screen, so the server refuses if the buyer replaced it meanwhile
        const seen_proof_url = order?.payment?.proofUrl ?? null;
        if (action === 'approve-payment') {
            approveM.mutate({ reference: paymentReference.trim() || undefined, seen_proof_url });
        }
        if (action === 'decline-payment') declineM.mutate({ reason: declineReason.trim(), seen_proof_url });
        if (action === 'ship') {
            shipM.mutate(
                manualShipping
                    ? {
                          courier_name: shipForm.courier_name?.trim(),
                          tracking_number: shipForm.tracking_number?.trim(),
                          tracking_url: shipForm.tracking_url?.trim() || undefined,
                          shipping_document_url: shipForm.shipping_document_url || undefined,
                      }
                    : {},
            );
        }
    };

    return {
        order,
        isLoading,
        action,
        setAction,
        rejectReason,
        setRejectReason,
        shipForm,
        setShipForm,
        uploadDocument,
        uploadingDocument: uploadM.isPending,
        submit,
        submitting:
            confirmM.isPending ||
            shipM.isPending ||
            deliverM.isPending ||
            rejectM.isPending ||
            approveM.isPending ||
            declineM.isPending,
        manualShipping,
        shipReady,
        declineReason,
        setDeclineReason,
        paymentReference,
        setPaymentReference,
        messages,
        messagesLoading: messagesQuery.isLoading,
        sendMessage,
        sendingMessage: sendM.isPending,
    };
}
