from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import User, Employee, Role, Shift

@admin.register(User)
class CustomUserAdmin(UserAdmin):
    fieldsets = UserAdmin.fieldsets + (
        ('Staff Info', {'fields': ('employee',)}),
    )

admin.site.register(Employee)
admin.site.register(Role)
admin.site.register(Shift)
