from django.contrib import admin
from .models import Booking, PreOrderItem, Customer


class PreOrderItemInline(admin.TabularInline):
    model = PreOrderItem
    extra = 0


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = ('booking_id', 'restaurant', 'table', 'date', 'time', 'guests', 'status', 'charge')
    list_filter = ('status', 'restaurant')
    search_fields = ('booking_id', 'customer_name')
    inlines = [PreOrderItemInline]


@admin.register(Customer)
class CustomerAdmin(admin.ModelAdmin):
    list_display = ('name', 'email', 'phone', 'status', 'created_at')
    list_filter = ('status',)