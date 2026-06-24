from urllib.parse import parse_qs
from django.contrib.auth import get_user_model
from django.contrib.auth.models import AnonymousUser
from channels.db import database_sync_to_async
from channels.middleware import BaseMiddleware
from rest_framework_simplejwt.tokens import AccessToken

User = get_user_model()

@database_sync_to_async
def get_user_from_token(token_string):
    try:
        validated_token = AccessToken(token_string)
        user_id = validated_token.get("user_id")
        user = User.objects.select_related('employee__role').get(id=user_id)
        return user
    except Exception:
        return AnonymousUser()

class TokenAuthMiddleware(BaseMiddleware):
    """
    Аутентификация WebSocket через JWT из cookies или query string.
    """
    async def __call__(self, scope, receive, send):
        # Попробуем достать токен из cookie
        token = None
        headers = dict(scope.get('headers', []))
        cookie_header = headers.get(b'cookie', b'').decode('utf-8')
        
        if cookie_header:
            cookies = {}
            for part in cookie_header.split('; '):
                if '=' in part:
                    key, _, value = part.partition('=')
                    cookies[key.strip()] = value.strip()
            token = cookies.get('access_token')

        # Или из query string: ws://host/ws/kitchen/?token=XXX
        if not token:
            query_string = scope.get('query_string', b'').decode('utf-8')
            query_params = parse_qs(query_string)
            token = query_params.get('token', [None])[0]

        if token:
            scope["user"] = await get_user_from_token(token)
        else:
            scope["user"] = AnonymousUser()

        return await super().__call__(scope, receive, send)
