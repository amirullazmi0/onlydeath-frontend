import { QueriesDataService } from '../../type';

export type OrdersQueryKeys =
    | 'orders'
    | 'order-by-id'
    | 'order-track'
    | 'order-messages'
    | 'admin-order-messages'
    | 'store-config'
    | 'store-settings';

export const ordersQueries: QueriesDataService<OrdersQueryKeys> = {
    orders: '/orders',
    'order-by-id': '/orders/:id',
    'order-track': '/orders/track',
    'order-messages': '/orders/messages',
    'admin-order-messages': '/orders/:id/messages',
    'store-config': '/store/config',
    'store-settings': '/store/settings',
};
