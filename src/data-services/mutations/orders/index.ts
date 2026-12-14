import { MutationDataService } from '../../type';

export type OrdersMutationKeys =
    | 'checkout'
    | 'cancel-order'
    | 'confirm-order'
    | 'ship-order'
    | 'deliver-order'
    | 'reject-order'
    | 'submit-payment-proof'
    | 'approve-payment'
    | 'decline-payment'
    | 'send-order-message'
    | 'send-admin-message'
    | 'read-admin-messages'
    | 'update-store-settings';

export const ordersMutations: MutationDataService<OrdersMutationKeys> = {
    checkout: {
        url: '/orders/checkout',
        method: 'POST',
    },
    'cancel-order': {
        url: '/orders/cancel',
        method: 'POST',
    },
    'confirm-order': {
        url: '/orders/:id/confirm',
        method: 'PATCH',
        refetchQueries: ['orders', 'order-by-id', 'dashboard'],
    },
    'ship-order': {
        url: '/orders/:id/ship',
        method: 'PATCH',
        refetchQueries: ['orders', 'order-by-id'],
    },
    'deliver-order': {
        url: '/orders/:id/deliver',
        method: 'PATCH',
        refetchQueries: ['orders', 'order-by-id', 'dashboard'],
    },
    'reject-order': {
        url: '/orders/:id/reject',
        method: 'PATCH',
        refetchQueries: ['orders', 'order-by-id', 'dashboard', 'finance'],
    },
    'submit-payment-proof': {
        url: '/orders/payment-proof',
        method: 'POST',
        refetchQueries: ['order-track'],
    },
    'approve-payment': {
        url: '/orders/:id/payment/approve',
        method: 'PATCH',
        refetchQueries: ['orders', 'order-by-id', 'dashboard', 'finance'],
    },
    'decline-payment': {
        url: '/orders/:id/payment/decline',
        method: 'PATCH',
        refetchQueries: ['orders', 'order-by-id'],
    },
    'send-order-message': {
        url: '/orders/messages',
        method: 'POST',
    },
    'send-admin-message': {
        url: '/orders/:id/messages',
        method: 'POST',
    },
    'read-admin-messages': {
        url: '/orders/:id/messages/read',
        method: 'PATCH',
        refetchQueries: ['orders'],
    },
    'update-store-settings': {
        url: '/store/settings',
        method: 'PATCH',
        refetchQueries: ['store-settings', 'store-config'],
    },
};
