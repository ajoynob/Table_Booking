from django.urls import path
from . import views

urlpatterns = [
    path('bookings/create/', views.CreateBookingView.as_view(), name='booking-create'),
    path('bookings/mine/', views.MyBookingsView.as_view(), name='my-bookings'),
    path('bookings/cancel/', views.CancelBookingView.as_view(), name='booking-cancel'),

    path('owner/dashboard/', views.OwnerDashboardView.as_view(), name='owner-dashboard'),
    path('owner/bookings/<str:booking_id>/', views.OwnerBookingDetailView.as_view(), name='owner-booking-detail'),

    path('admin/dashboard-stats/', views.AdminDashboardStatsView.as_view(), name='admin-dashboard-stats'),
    path('admin/bookings/', views.AdminBookingsListView.as_view(), name='admin-bookings'),
    path('admin/customers/', views.AdminCustomersListView.as_view(), name='admin-customers'),
    path('admin/customers/<int:pk>/', views.AdminCustomerDetailView.as_view(), name='admin-customer-detail'),
    path('admin/customers/<int:pk>/toggle-status/', views.AdminCustomerToggleStatusView.as_view(), name='admin-customer-toggle'),
]