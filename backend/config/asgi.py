import os
from django.core.asgi import get_asgi_application

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings.prod')
# Инициализация Django ДО импорта любых моделей/middleware
django_asgi_app = get_asgi_application()

# Эти импорты ПОСЛЕ get_asgi_application(), иначе AppRegistryNotReady
from channels.routing import ProtocolTypeRouter, URLRouter
from core.middleware import TokenAuthMiddleware
import apps.orders.routing

application = ProtocolTypeRouter({
    "http": django_asgi_app,
    "websocket": TokenAuthMiddleware(
        URLRouter(
            apps.orders.routing.websocket_urlpatterns
        )
    ),
})
