import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { toast } from 'sonner';
import useMutationApiRequest from '@/hooks/react-query/useMutationApiRequest';
import useQueryApiRequest from '@/hooks/react-query/useQueryApiRequest';
import { useCartStore } from '@/stores/cart.store';
import type { GlobalApiResponse } from '@/types/api/responses';
import type { CancelOrderRequest, CancelOrderResponse, OrderMessage, TrackOrderResponse } from '@/types/order';

const trackSchema = yup.object().shape({
    order_no: yup.string().required('Order number is required'),
    email: yup.string().required('Email is required').email('Invalid email'),
});

type TrackFormData = yup.InferType<typeof trackSchema>;

export default function useTrack() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const addToCart = useCartStore((s) => s.add);
    const orderNo = searchParams.get('order_no') ?? '';
    const email = searchParams.get('email') ?? '';
    // Links from our emails carry both, so the order opens without retyping them
    const [query, setQuery] = useState<TrackFormData | null>(
        orderNo && email ? { order_no: orderNo.toUpperCase(), email } : null,
    );
    const [cancelOpen, setCancelOpen] = useState(searchParams.get('action') === 'cancel');

    const form = useForm<TrackFormData>({
        resolver: yupResolver(trackSchema),
        defaultValues: { order_no: orderNo, email },
    });

    const { data, isFetching, refetch } = useQueryApiRequest<GlobalApiResponse<TrackOrderResponse>>({
        key: 'order-track',
        queries: query ?? undefined,
        options: { enabled: !!query, retry: false },
    });

    const onSubmit = form.handleSubmit((values) => {
        const next = { order_no: values.order_no.trim().toUpperCase(), email: values.email.trim() };
        if (query && query.order_no === next.order_no && query.email === next.email) refetch();
        else setQuery(next);
    });

    const order = query ? data?.data : undefined;

    const payNow = () => {
        if (!order?.payment?.payment_url) {
            toast.error('Could not open the payment page');
            return;
        }
        window.location.assign(order.payment.payment_url);
    };

    const cancelMutation = useMutationApiRequest<GlobalApiResponse<CancelOrderResponse>, CancelOrderRequest>({
        key: 'cancel-order',
        options: {
            onSuccess: (res) => {
                res?.data.cart_items.forEach(({ quantity, ...item }) => addToCart(item, quantity));
                setCancelOpen(false);
                router.push('/cart');
            },
            // Usually paid in the meantime; show the current status
            onError: () => {
                setCancelOpen(false);
                refetch();
            },
        },
    });

    // ---- Manual transfer receipt ----
    const proofMutation = useMutationApiRequest<GlobalApiResponse<unknown>, FormData>({
        key: 'submit-payment-proof',
    });

    const submitProof = async (file: File, note: string) => {
        if (!order) return false;
        const body = new FormData();
        body.append('order_no', order.order_no);
        body.append('email', order.customer_email);
        if (note.trim()) body.append('note', note.trim());
        body.append('file', file);
        try {
            await proofMutation.mutateAsync(body);
            return true;
        } catch {
            return false;
        }
    };

    // ---- Chat ----
    const buyer = order ? { order_no: order.order_no, email: order.customer_email } : undefined;
    const messagesQuery = useQueryApiRequest<GlobalApiResponse<OrderMessage[]>>({
        key: 'order-messages',
        queries: buyer,
        // Polled: replies show up without reloading the page
        options: { enabled: !!buyer, refetchInterval: 10_000, retry: false },
        config: { errorNotification: false },
    });

    const sendMutation = useMutationApiRequest<GlobalApiResponse<OrderMessage[]>, FormData>({
        key: 'send-order-message',
        config: { showLoading: false, successNotification: false, errorNotification: true },
    });

    const sendMessage = async (text: string, file?: File) => {
        if (!buyer) return false;
        const body = new FormData();
        body.append('order_no', buyer.order_no);
        body.append('email', buyer.email);
        if (text) body.append('body', text);
        if (file) body.append('file', file);
        try {
            await sendMutation.mutateAsync(body);
            await messagesQuery.refetch();
            return true;
        } catch {
            return false;
        }
    };

    const cancelOrder = () => {
        if (order) cancelMutation.mutate({ order_no: order.order_no, email: order.customer_email });
    };

    return {
        form,
        onSubmit,
        order,
        isFetching,
        payNow,
        // A cancel link on an order that is already paid simply shows its status
        cancelOpen: cancelOpen && order?.status === 'PENDING_PAYMENT',
        setCancelOpen,
        cancelOrder,
        cancelling: cancelMutation.isPending,
        submitProof,
        submittingProof: proofMutation.isPending,
        messages: messagesQuery.data?.data ?? [],
        messagesLoading: messagesQuery.isLoading,
        sendMessage,
        sendingMessage: sendMutation.isPending,
    };
}
