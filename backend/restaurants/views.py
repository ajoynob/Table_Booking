from rest_framework import generics
from rest_framework.views import APIView
from rest_framework.response import Response
from django.db.models import Q
from django.shortcuts import get_object_or_404

from .models import Restaurant, Table, MenuItem, RestaurantApplication
from .serializers import (
    RestaurantListSerializer, RestaurantDetailSerializer,
    TableSerializer, TableWriteSerializer,
    MenuItemSerializer, MenuItemWriteSerializer,
    RestaurantAdminListSerializer, RestaurantAdminUpdateSerializer,
    RestaurantApplicationSerializer,
)


class RestaurantListView(generics.ListAPIView):
    serializer_class = RestaurantListSerializer

    def get_queryset(self):
        qs = Restaurant.objects.filter(status='Active')
        q = self.request.query_params.get('q')
        min_rating = self.request.query_params.get('minRating')
        max_price = self.request.query_params.get('maxPrice')
        sort_by = self.request.query_params.get('sortBy')
        offers_only = self.request.query_params.get('offersOnly')

        if q:
            qs = qs.filter(
                Q(name__icontains=q) |
                Q(cuisine__icontains=q) |
                Q(menu_items__name__icontains=q) |
                Q(menu_items__category__icontains=q)
            ).distinct()

        if min_rating:
            qs = qs.filter(rating__gte=min_rating)
        if max_price:
            qs = qs.filter(price_from__lte=max_price)
        if offers_only == 'true':
            qs = qs.exclude(special_offer__isnull=True).exclude(special_offer__exact='')

        if sort_by == 'price':
            qs = qs.order_by('price_from')
        elif sort_by == 'popularity':
            qs = qs.order_by('-reviews_count')
        elif sort_by == 'distance':
            qs = qs.order_by('location_label')
        else:
            qs = qs.order_by('-rating')

        return qs


class RestaurantDetailView(generics.RetrieveAPIView):
    queryset = Restaurant.objects.all()
    serializer_class = RestaurantDetailSerializer


class AvailableTablesView(APIView):
    def get(self, request, pk):
        from bookings.models import Booking

        restaurant = get_object_or_404(Restaurant, pk=pk)
        date = request.query_params.get('date')
        time = request.query_params.get('time')
        guests = int(request.query_params.get('guests', 1) or 1)

        tables = restaurant.tables.all().order_by('table_number')

        booked_table_ids = set()
        if date and time:
            booked_table_ids = set(
                Booking.objects.filter(restaurant=restaurant, date=date, time=time)
                .exclude(status='cancelled')
                .values_list('table_id', flat=True)
            )

        result = []
        for t in tables:
            if t.status == 'maintenance':
                computed_status = 'maintenance'
            elif t.id in booked_table_ids:
                computed_status = 'booked'
            elif t.seats is not None and t.seats < guests:
                computed_status = 'too_small'
            else:
                computed_status = 'available'

            result.append({
                'id': t.id, 'table_number': t.table_number, 'table_type': t.table_type,
                'seats': t.seats, 'computed_status': computed_status,
            })

        return Response({
            'restaurant_name': restaurant.name,
            'restaurant_cuisine': restaurant.cuisine,
            'tables': result,
        })


# ============================================================
# OWNER — TABLE / MENU MANAGEMENT (আগের ধাপ থেকে অপরিবর্তিত)
# ============================================================

class OwnerTablesView(APIView):
    def get(self, request):
        restaurant_id = request.query_params.get('restaurant_id')
        tables = Table.objects.filter(restaurant_id=restaurant_id).order_by('table_number')
        return Response(TableSerializer(tables, many=True).data)

    def post(self, request):
        restaurant_id = request.data.get('restaurant_id')
        restaurant = get_object_or_404(Restaurant, pk=restaurant_id)
        serializer = TableWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(restaurant=restaurant)
        return Response(serializer.data, status=201)


class OwnerTableDetailView(APIView):
    def patch(self, request, pk):
        table = get_object_or_404(Table, pk=pk)
        serializer = TableWriteSerializer(table, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def delete(self, request, pk):
        table = get_object_or_404(Table, pk=pk)
        table.delete()
        return Response({'success': True})


class OwnerMenuItemsView(APIView):
    def get(self, request):
        restaurant_id = request.query_params.get('restaurant_id')
        items = MenuItem.objects.filter(restaurant_id=restaurant_id).order_by('category', 'name')
        return Response(MenuItemSerializer(items, many=True).data)

    def post(self, request):
        restaurant_id = request.data.get('restaurant_id')
        restaurant = get_object_or_404(Restaurant, pk=restaurant_id)
        serializer = MenuItemWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(restaurant=restaurant)
        return Response(serializer.data, status=201)


class OwnerMenuItemDetailView(APIView):
    def patch(self, request, pk):
        item = get_object_or_404(MenuItem, pk=pk)
        serializer = MenuItemWriteSerializer(item, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def delete(self, request, pk):
        item = get_object_or_404(MenuItem, pk=pk)
        item.delete()
        return Response({'success': True})


# ============================================================
# OWNER — RESTAURANT APPLICATION (Register Restaurant ফর্ম)
# ============================================================

class RestaurantApplicationCreateView(APIView):
    """POST /api/restaurants/apply/ — owner-dashboard.html-এর Register ফর্ম থেকে।"""

    def post(self, request):
        name = request.data.get('name', '').strip()
        email = request.data.get('email', '').strip()
        tables = request.data.get('tables')

        if not name or not email or not tables:
            return Response({'error': 'All fields are required.'}, status=400)

        application = RestaurantApplication.objects.create(
            name=name, owner_email=email, tables_requested=tables, status='pending',
        )
        return Response(RestaurantApplicationSerializer(application).data, status=201)


# ============================================================
# ADMIN — RESTAURANT APPROVALS
# ============================================================

class AdminPendingApprovalsView(APIView):
    """GET /api/admin/approvals/"""

    def get(self, request):
        applications = RestaurantApplication.objects.filter(status='pending').order_by('applied_at')
        return Response(RestaurantApplicationSerializer(applications, many=True).data)


class AdminApproveApplicationView(APIView):
    """
    POST /api/admin/approvals/<pk>/approve/
    আবেদন Approve করলে একটা নতুন Active Restaurant তৈরি হয় (খালি details সহ,
    পরে Owner Dashboard থেকে পূরণ করা যাবে — Auth যোগ হলে সংশ্লিষ্ট owner-এর সাথে লিংক হবে)।
    """

    def post(self, request, pk):
        application = get_object_or_404(RestaurantApplication, pk=pk)
        application.status = 'approved'
        application.save()

        restaurant = Restaurant.objects.create(
            name=application.name,
            cuisine='Not set yet',
            status='Active',
        )
        for i in range(1, (application.tables_requested or 1) + 1):
            Table.objects.create(restaurant=restaurant, table_number=f"T{i:02d}", seats=2)

        return Response({'success': True, 'restaurant_id': restaurant.id})


class AdminRejectApplicationView(APIView):
    """POST /api/admin/approvals/<pk>/reject/"""

    def post(self, request, pk):
        application = get_object_or_404(RestaurantApplication, pk=pk)
        application.status = 'rejected'
        application.save()
        return Response({'success': True})


# ============================================================
# ADMIN — RESTAURANT MANAGEMENT
# ============================================================

class AdminRestaurantsListView(APIView):
    """GET /api/admin/restaurants/?q=..."""

    def get(self, request):
        qs = Restaurant.objects.all().order_by('-created_at')
        q = request.query_params.get('q')
        if q:
            qs = qs.filter(Q(name__icontains=q) | Q(cuisine__icontains=q))
        return Response(RestaurantAdminListSerializer(qs, many=True).data)


class AdminRestaurantUpdateView(APIView):
    """PATCH /api/admin/restaurants/<pk>/"""

    def patch(self, request, pk):
        restaurant = get_object_or_404(Restaurant, pk=pk)
        serializer = RestaurantAdminUpdateSerializer(restaurant, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(RestaurantAdminListSerializer(restaurant).data)