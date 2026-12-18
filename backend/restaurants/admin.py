from django.contrib import admin
from .models import Restaurant, Table, MenuItem, Facility, Review, RestaurantApplication


class TableInline(admin.TabularInline):
    model = Table
    extra = 1


class MenuItemInline(admin.TabularInline):
    model = MenuItem
    extra = 1


class FacilityInline(admin.TabularInline):
    model = Facility
    extra = 1


@admin.register(Restaurant)
class RestaurantAdmin(admin.ModelAdmin):
    list_display = ('name', 'cuisine', 'rating', 'price_from', 'status', 'total_tables')
    list_filter = ('status', 'cuisine')
    search_fields = ('name', 'cuisine', 'address')
    inlines = [TableInline, MenuItemInline, FacilityInline]


@admin.register(Table)
class TableAdmin(admin.ModelAdmin):
    list_display = ('restaurant', 'table_number', 'table_type', 'seats', 'status')
    list_filter = ('status', 'table_type', 'restaurant')


@admin.register(MenuItem)
class MenuItemAdmin(admin.ModelAdmin):
    list_display = ('name', 'restaurant', 'category', 'price', 'is_available')
    list_filter = ('category', 'is_available', 'restaurant')
    search_fields = ('name',)


@admin.register(Facility)
class FacilityAdmin(admin.ModelAdmin):
    list_display = ('name', 'restaurant')


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ('reviewer_name', 'restaurant', 'rating', 'created_at')
    list_filter = ('restaurant',)


@admin.register(RestaurantApplication)
class RestaurantApplicationAdmin(admin.ModelAdmin):
    list_display = ('name', 'owner_email', 'tables_requested', 'status', 'applied_at')
    list_filter = ('status',)