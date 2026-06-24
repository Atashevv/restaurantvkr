import os
import urllib.request
from django.core.files.base import ContentFile
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.dev")
django.setup()

from apps.menu.models import MenuItem

images = [
    ("Цезарь с курицей", "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800&q=80&fm=webp"),
    ("Стейк Рибай", "https://images.unsplash.com/photo-1600891964092-4316c288032e?w=800&q=80&fm=webp"),
    ("Тирамису", "https://images.unsplash.com/photo-1571115177098-24ec42ed204d?w=800&q=80&fm=webp"),
    ("Том-Ям", "https://images.unsplash.com/photo-1548943487-a2e4f43e485e?w=800&q=80&fm=webp"),
    ("Бургер Классик", "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800&q=80&fm=webp"),
    ("Капучино", "https://images.unsplash.com/photo-1589396349377-f273b0f3e1b7?w=800&q=80&fm=webp"),
]

for name, url in images:
    items = MenuItem.objects.filter(name__icontains=name)
    if not items.exists():
        continue
    for item in items:
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req) as response:
                content = response.read()
                filename = f"{name.replace(' ', '_')}.webp"
                item.image.save(filename, ContentFile(content), save=True)
                print(f"Saved {filename} to {item.name}")
        except Exception as e:
            print(f"Failed to fetch {url}: {e}")

print("Done generating WebP images.")
