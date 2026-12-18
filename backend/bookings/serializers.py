from rest_framework import serializers
from .models import Booking


class PreOrderItemInputSerializer(serializers.Serializer):
    id = serializers.CharField(required=False, allow_blank=True)
    name = serializers.CharField()
    price = serializers.IntegerField()
    qty = serializers.IntegerField()


class BookingCreateSerializer(serializers.Serializer):
    restaurant_id = serializers.IntegerField()
    table_id = serializers.IntegerField(required=False, allow_null=True)
    date = serializers.CharField()
    time = serializers.CharField()
    guests = serializers.IntegerField()
    charge = serializers.IntegerField(required=False, default=0)
    preordered = serializers.BooleanField(required=False, default=False)
    preorder_items = PreOrderItemInputSerializer(many=True, required=False)
    payment_method = serializers.CharField(required=False, allow_null=True, allow_blank=True)
    customer_name = serializers.CharField(required=False, allow_blank=True, default='Guest')
    customer_email = serializers.CharField(required=False, allow_blank=True, default='')
    customer_phone = serializers.CharField(required=False, allow_blank=True, default='')


class BookingListSerializer(serializers.ModelSerializer):
    ref = serializers.CharField(source='booking_id')
    restaurant_name = serializers.CharField(source='restaurant.name')
    cuisine = serializers.CharField(source='restaurant.cuisine')
    table_label = serializers.SerializerMethodField()
    payment_label = serializers.SerializerMethodField()

    class Meta:
        model = Booking
        fields = [
            'id', 'ref', 'restaurant_name', 'cuisine', 'status',
            'date', 'time', 'guests', 'table_label', 'payment_label', 'charge',
        ]

    def get_table_label(self, obj):
        if obj.table:
            return f"{obj.table.table_number} ({obj.table.table_type} - {obj.table.seats} Seats)"
        return "N/A"

    def get_payment_label(self, obj):
        if obj.charge and obj.charge > 0:
            method = obj.payment_method or "card"
            return f"Paid ৳{obj.charge} via {method}"
        return "Free Reservation"


class AdminBookingListSerializer(serializers.ModelSerializer):
    """Admin > Bookings পেজের টেবিলের জন্য।"""
    booking_ref = serializers.CharField(source='booking_id')
    restaurant_name = serializers.CharField(source='restaurant.name')

    class Meta:
        model = Booking
        fields = ['id', 'booking_ref', 'customer_name', 'restaurant_name', 'date', 'guests', 'status', 'charge', 'payment_method']