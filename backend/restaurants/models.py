from django.db import models


class Restaurant(models.Model):
    STATUS_CHOICES = [
        ('Active', 'Active'),
        ('Inactive', 'Inactive'),
        ('Suspended', 'Suspended'),
    ]

    name = models.CharField(max_length=150)
    cuisine = models.CharField(max_length=100, blank=True)
    description = models.TextField(blank=True)

    hero_image = models.CharField(max_length=500, blank=True)
    side_image = models.CharField(max_length=500, blank=True)

    address = models.CharField(max_length=255, blank=True)
    location_label = models.CharField(max_length=100, blank=True)
    phone = models.CharField(max_length=30, blank=True)
    hours = models.CharField(max_length=100, blank=True)

    price_from = models.IntegerField(default=0, blank=True, null=True)
    rating = models.FloatField(default=0, blank=True, null=True)
    reviews_count = models.IntegerField(default=0, blank=True, null=True)

    special_offer = models.CharField(max_length=100, blank=True, null=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='Active', blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.name

    @property
    def total_tables(self):
        return self.tables.count()

    @property
    def available_tables_count(self):
        return self.tables.filter(status='available').count()


class Table(models.Model):
    STATUS_CHOICES = [
        ('available', 'Available'),
        ('booked', 'Booked'),
        ('maintenance', 'Maintenance'),
    ]
    TYPE_CHOICES = [
        ('Indoor', 'Indoor'),
        ('Outdoor', 'Outdoor'),
        ('Couple', 'Couple'),
        ('Family', 'Family'),
        ('Rooftop', 'Rooftop'),
    ]

    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE, related_name='tables')
    table_number = models.CharField(max_length=10, blank=True)
    table_type = models.CharField(max_length=20, choices=TYPE_CHOICES, default='Indoor', blank=True)
    seats = models.IntegerField(default=2, blank=True, null=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='available', blank=True)

    class Meta:
        ordering = ['table_number']

    def __str__(self):
        return f"{self.restaurant.name} — {self.table_number}"


class MenuItem(models.Model):
    CATEGORY_CHOICES = [
        ('Burger', 'Burger'),
        ('Chicken', 'Chicken'),
        ('Pizza', 'Pizza'),
        ('Drinks', 'Drinks'),
        ('Desserts', 'Desserts'),
        ('Other', 'Other'),
    ]

    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE, related_name='menu_items')
    name = models.CharField(max_length=150, blank=True)
    price = models.IntegerField(default=0, blank=True, null=True)
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES, default='Other', blank=True)
    image = models.CharField(max_length=500, blank=True)
    is_available = models.BooleanField(default=True, blank=True)

    class Meta:
        ordering = ['category', 'name']

    def __str__(self):
        return f"{self.name} (৳{self.price})"


class Facility(models.Model):
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE, related_name='facilities')
    name = models.CharField(max_length=100, blank=True)
    icon = models.CharField(max_length=10, blank=True)

    def __str__(self):
        return f"{self.name} — {self.restaurant.name}"


class Review(models.Model):
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE, related_name='reviews')
    reviewer_name = models.CharField(max_length=100, blank=True)
    rating = models.FloatField(default=5, blank=True, null=True)
    comment = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.reviewer_name} — {self.rating}★ ({self.restaurant.name})"


class RestaurantApplication(models.Model):
    """
    Owner Dashboard-এর 'Register Restaurant' ফর্ম থেকে জমা হওয়া আবেদন।
    Admin Dashboard-এর 'Pending Restaurant Approvals' সেকশন এই মডেল থেকে ডাটা দেখায়।
    Approve করলে একটা নতুন Restaurant তৈরি হয় (Active, ফাঁকা details সহ —
    পরে Owner Dashboard থেকে সেটা পূরণ করা যাবে, Auth যোগ হলে)।
    """
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    ]

    name = models.CharField(max_length=150)
    owner_email = models.CharField(max_length=150, blank=True)
    tables_requested = models.IntegerField(default=1, blank=True, null=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    applied_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} ({self.status})"