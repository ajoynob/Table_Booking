from django.db import models
from django.utils.crypto import get_random_string
from restaurants.models import Restaurant, Table, MenuItem


def generate_booking_id():
    return "BK" + get_random_string(6, allowed_chars='0123456789')


class Customer(models.Model):
    """
    এখনো কোনো Login/Auth নেই, তাই প্রতিটা বুকিং-এর সময় email/phone/name দিয়ে
    matching করে একটা Customer রেকর্ড তৈরি বা reuse করা হয় (bookings/views.py
    দেখুন)। Auth যোগ হলে এটা directly logged-in user-এর সাথে লিংক হবে।
    """
    STATUS_CHOICES = [('active', 'Active'), ('suspended', 'Suspended')]

    name = models.CharField(max_length=150, blank=True, default='Guest')
    email = models.CharField(max_length=150, blank=True)
    phone = models.CharField(max_length=30, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='active')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class Booking(models.Model):
    STATUS_CHOICES = [
        ('upcoming', 'Upcoming'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    ]

    booking_id = models.CharField(max_length=20, unique=True, default=generate_booking_id, editable=False)
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE, related_name='bookings')
    table = models.ForeignKey(Table, on_delete=models.SET_NULL, null=True, blank=True, related_name='bookings')
    customer = models.ForeignKey(Customer, on_delete=models.SET_NULL, null=True, blank=True, related_name='bookings')

    customer_name = models.CharField(max_length=150, blank=True, default='Guest')
    customer_phone = models.CharField(max_length=30, blank=True)
    customer_email = models.CharField(max_length=150, blank=True)

    date = models.CharField(max_length=20, blank=True)
    time = models.CharField(max_length=20, blank=True)
    guests = models.IntegerField(default=2, blank=True, null=True)

    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='upcoming', blank=True)
    charge = models.IntegerField(default=0, blank=True, null=True)
    preordered = models.BooleanField(default=False, blank=True)
    payment_method = models.CharField(max_length=30, blank=True, null=True)

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.booking_id} — {self.restaurant.name}"


class PreOrderItem(models.Model):
    booking = models.ForeignKey(Booking, on_delete=models.CASCADE, related_name='preorder_items')
    menu_item = models.ForeignKey(MenuItem, on_delete=models.SET_NULL, null=True, blank=True)
    name = models.CharField(max_length=150, blank=True)
    price = models.IntegerField(default=0, blank=True, null=True)
    quantity = models.IntegerField(default=1, blank=True, null=True)

    def __str__(self):
        return f"{self.name} x{self.quantity}"