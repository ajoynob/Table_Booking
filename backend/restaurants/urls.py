from django.urls import path
from . import views

urlpatterns = [
    path('restaurants/', views.RestaurantListView.as_view(), name='restaurant-list'),
    path('restaurants/apply/', views.RestaurantApplicationCreateView.as_view(), name='restaurant-apply'),
    path('restaurants/<int:pk>/', views.RestaurantDetailView.as_view(), name='restaurant-detail'),
    path('restaurants/<int:pk>/tables/', views.AvailableTablesView.as_view(), name='restaurant-available-tables'),

    path('owner/tables/', views.OwnerTablesView.as_view(), name='owner-tables'),
    path('owner/tables/<int:pk>/', views.OwnerTableDetailView.as_view(), name='owner-table-detail'),
    path('owner/menu/', views.OwnerMenuItemsView.as_view(), name='owner-menu'),
    path('owner/menu/<int:pk>/', views.OwnerMenuItemDetailView.as_view(), name='owner-menu-detail'),

    path('admin/approvals/', views.AdminPendingApprovalsView.as_view(), name='admin-approvals'),
    path('admin/approvals/<int:pk>/approve/', views.AdminApproveApplicationView.as_view(), name='admin-approve'),
    path('admin/approvals/<int:pk>/reject/', views.AdminRejectApplicationView.as_view(), name='admin-reject'),
    path('admin/restaurants/', views.AdminRestaurantsListView.as_view(), name='admin-restaurants'),
    path('admin/restaurants/<int:pk>/', views.AdminRestaurantUpdateView.as_view(), name='admin-restaurant-detail'),
]