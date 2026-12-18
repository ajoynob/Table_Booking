from rest_framework import serializers
from .models import Restaurant, Table, MenuItem, Facility, Review, RestaurantApplication


class TableSerializer(serializers.ModelSerializer):
    class Meta:
        model = Table
        fields = ['id', 'table_number', 'table_type', 'seats', 'status']


class TableWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Table
        fields = ['id', 'restaurant', 'table_number', 'table_type', 'seats', 'status']
        extra_kwargs = {'restaurant': {'required': False}}


class MenuItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = MenuItem
        fields = ['id', 'name', 'price', 'category', 'image', 'is_available']


class MenuItemWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = MenuItem
        fields = ['id', 'restaurant', 'name', 'price', 'category', 'image', 'is_available']
        extra_kwargs = {'restaurant': {'required': False}}


class FacilitySerializer(serializers.ModelSerializer):
    class Meta:
        model = Facility
        fields = ['id', 'name', 'icon']


class ReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = Review
        fields = ['id', 'reviewer_name', 'rating', 'comment', 'created_at']


class RestaurantListSerializer(serializers.ModelSerializer):
    image = serializers.URLField(source='hero_image')
    available_tables_count = serializers.ReadOnlyField()

    class Meta:
        model = Restaurant
        fields = [
            'id', 'name', 'cuisine', 'image', 'price_from', 'rating',
            'reviews_count', 'location_label', 'special_offer',
            'status', 'available_tables_count',
        ]


class RestaurantDetailSerializer(serializers.ModelSerializer):
    tables = TableSerializer(many=True, read_only=True)
    menu_items = MenuItemSerializer(many=True, read_only=True)
    facilities = FacilitySerializer(many=True, read_only=True)
    reviews = ReviewSerializer(many=True, read_only=True)
    total_tables = serializers.ReadOnlyField()
    available_tables_count = serializers.ReadOnlyField()

    class Meta:
        model = Restaurant
        fields = [
            'id', 'name', 'cuisine', 'description', 'hero_image', 'side_image',
            'address', 'location_label', 'phone', 'hours', 'price_from',
            'rating', 'reviews_count', 'special_offer', 'status',
            'total_tables', 'available_tables_count',
            'tables', 'menu_items', 'facilities', 'reviews',
        ]


class RestaurantAdminListSerializer(serializers.ModelSerializer):
    """Admin > Restaurants পেজের টেবিলের জন্য — সব স্ট্যাটাসের রেস্টুরেন্ট দেখায়।"""
    total_tables = serializers.ReadOnlyField()

    class Meta:
        model = Restaurant
        fields = ['id', 'name', 'cuisine', 'rating', 'location_label', 'total_tables', 'status']


class RestaurantAdminUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Restaurant
        fields = ['name', 'cuisine', 'status']


class RestaurantApplicationSerializer(serializers.ModelSerializer):
    class Meta:
        model = RestaurantApplication
        fields = ['id', 'name', 'owner_email', 'tables_requested', 'status', 'applied_at']