import json
from channels.generic.websocket import AsyncWebsocketConsumer

class KitchenConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        # Принимаем все WS-подключения к кухонному экрану.
        # JWT-аутентификация работает через REST API, а не через WS-хендшейк
        # (браузер не передаёт Authorization header при открытии WS).
        await self.channel_layer.group_add(
            "kitchen",
            self.channel_name
        )
        await self.accept()

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard(
            "kitchen",
            self.channel_name
        )

    # Прием сообщений от вебсокета клиента (если нужно)
    async def receive(self, text_data):
        pass

    # Кастомные обработчики событий от Django Channels
    async def kitchen_message(self, event):
        # Отправляем сообщение всем подключённым клиентам группы kitchen
        await self.send(text_data=json.dumps({
            "action": event["action"],
            "order_id": event.get("order_id"),
            "item_id": event.get("item_id"),
            "new_status": event.get("new_status")
        }))
