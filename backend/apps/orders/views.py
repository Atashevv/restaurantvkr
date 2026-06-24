from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.utils import timezone
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from .models import Table, Order, OrderItem
from .serializers import TableSerializer, OrderSerializer, OrderItemSerializer
from apps.menu.models import MenuItem

class TableViewSet(viewsets.ModelViewSet):
    queryset = Table.objects.all()
    serializer_class = TableSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Table.objects.filter(is_active=True)

class OrderViewSet(viewsets.ModelViewSet):
    queryset = Order.objects.all().prefetch_related('items', 'items__item')
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None  # Кухня/POS должны видеть ВСЕ заказы без пагинации

    def get_queryset(self):
        qs = Order.objects.all().prefetch_related(
            'items', 'items__item'
        ).select_related('table').order_by('-created_at')
        # Если передан параметр status, фильтруем по нему
        status_filter = self.request.query_params.get('status')
        if status_filter:
            qs = qs.filter(status=status_filter)
        return qs

    def perform_create(self, serializer):
        user = self.request.user
        waiter = user.employee if hasattr(user, 'employee') else None
        order = serializer.save(waiter=waiter)

        # Уведомляем кухню о новом заказе через WebSocket
        channel_layer = get_channel_layer()
        async_to_sync(channel_layer.group_send)(
            "kitchen",
            {
                "type": "kitchen.message",
                "action": "new_order",
                "order_id": str(order.id)
            }
        )

    # Custom action to add items to an order
    @action(detail=True, methods=['post'], url_path='add-items')
    def add_items(self, request, pk=None):
        order = self.get_object()
        items_data = request.data.get('items', [])
        
        created_items = []
        subtotal = order.subtotal
        
        for item_data in items_data:
            menu_item = MenuItem.objects.get(id=item_data['item_id'])
            qty = int(item_data.get('quantity', 1))
            price = menu_item.price
            
            order_item = OrderItem.objects.create(
                order=order,
                item=menu_item,
                quantity=qty,
                price=price,
                modifiers=item_data.get('modifiers', []),
                comment=item_data.get('comment', '')
            )
            created_items.append(order_item)
            subtotal += (price * qty)
        
        # Calculate new total
        order.subtotal = subtotal
        order.total = subtotal - order.discount + order.tax + order.tips
        order.save()
        
        # Notify kitchen via WebSocket
        channel_layer = get_channel_layer()
        async_to_sync(channel_layer.group_send)(
            "kitchen",
            {
                "type": "kitchen.message",
                "action": "new_order_items",
                "order_id": str(order.id)
            }
        )
        
        return Response(OrderSerializer(order).data)

    @action(detail=True, methods=['patch'], url_path='status')
    def update_status(self, request, pk=None):
        order = self.get_object()
        new_status = request.data.get('status')
        if new_status in dict(Order.Status.choices):
            order.status = new_status
            if new_status in [Order.Status.PAID, Order.Status.CANCELLED]:
                order.closed_at = timezone.now()
            order.save()

            # При оплате создаём запись Payment в финансовом модуле
            if new_status == Order.Status.PAID:
                from apps.finance.models import Payment as FinancePayment
                payment_method = request.data.get('payment_method', 'cash')
                # Валидируем метод оплаты
                valid_methods = [m[0] for m in FinancePayment.Method.choices]
                if payment_method not in valid_methods:
                    payment_method = 'cash'
                cashier = getattr(request.user, 'employee', None)
                FinancePayment.objects.create(
                    order=order,
                    amount=order.total,
                    method=payment_method,
                    cashier=cashier,
                )

            return Response(OrderSerializer(order).data)
        return Response({"error": "Invalid status"}, status=status.HTTP_400_BAD_REQUEST)

class OrderItemViewSet(viewsets.ModelViewSet):
    queryset = OrderItem.objects.all()
    serializer_class = OrderItemSerializer
    permission_classes = [permissions.IsAuthenticated]

    @action(detail=True, methods=['patch'], url_path='status')
    def update_status(self, request, pk=None):
        order_item = self.get_object()
        new_status = request.data.get('status')
        if new_status in dict(OrderItem.Status.choices):
            order_item.status = new_status
            order_item.save()
            
            # If all items are ready, we could technically update main order status
            
            # Notify clients
            channel_layer = get_channel_layer()
            async_to_sync(channel_layer.group_send)(
                "kitchen",
                {
                    "type": "kitchen.message",
                    "action": "item_status_changed",
                    "item_id": str(order_item.id),
                    "new_status": new_status
                }
            )
            return Response(OrderItemSerializer(order_item).data)
        return Response({"error": "Invalid status"}, status=status.HTTP_400_BAD_REQUEST)
