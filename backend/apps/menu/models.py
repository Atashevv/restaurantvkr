import uuid
from django.db import models

class Category(models.Model):
    id         = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name       = models.CharField(max_length=100)
    sort_order = models.IntegerField(default=0)
    is_active  = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['sort_order', 'name']

    def __str__(self):
        return self.name

class MenuItem(models.Model):
    id          = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    category    = models.ForeignKey(Category, on_delete=models.CASCADE, related_name='items')
    name        = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    price       = models.DecimalField(max_digits=10, decimal_places=2)
    cost        = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    image       = models.ImageField(upload_to='menu_images/', blank=True, null=True)
    is_active   = models.BooleanField(default=True)
    sort_order  = models.IntegerField(default=0)
    created_at  = models.DateTimeField(auto_now_add=True)
    updated_at  = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['sort_order', 'name']

    def __str__(self):
        return self.name

class ModifierGroup(models.Model):
    id          = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    item        = models.ForeignKey(MenuItem, on_delete=models.CASCADE, related_name='modifier_groups')
    name        = models.CharField(max_length=100)
    is_required = models.BooleanField(default=False)
    multi_select = models.BooleanField(default=False)

    def __str__(self):
        return f"{self.name} ({self.item.name})"

class Modifier(models.Model):
    id          = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    group       = models.ForeignKey(ModifierGroup, on_delete=models.CASCADE, related_name='options')
    name        = models.CharField(max_length=100)
    price_delta = models.DecimalField(max_digits=10, decimal_places=2, default=0)

    def __str__(self):
        return self.name
