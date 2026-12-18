from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status as http_status
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.db.models import Q

from restaurants.models import Restaurant, Table, RestaurantApplication
from .models import Booking, PreOrderItem, Customer
from .serializers import BookingCreateSerializer, BookingListSerializer, AdminBookingListSerializer


def get_or_create_customer(name, email, phone):
    """
    কোনো Login নেই এখনো, তাই email > phone > name — এই ক্রমে matching করে
    Customer রেকর্ড খুঁজে বা তৈরি করে। ইমেইল/ফোন না দিলে সব "Guest" বুকিং
    একটাই সাধারণ Customer রেকর্ডে মার্জ হবে (Auth যোগ হলে ঠিক হয়ে যাবে)।
    """
    name = name or 'Guest'
    if email:
        customer, _ = Customer.objects.get_or_create(email=email, defaults={'name': name, 'phone': phone or ''})
    elif phone:
        customer, _ = Customer.objects.get_or_create(phone=phone, defaults={'name': name, 'email': ''})
    else:
        customer, _ = Customer.objects.get_or_create(name=name, email='', phone='')
    return customer


class CreateBookingView(APIView):
    def post(self, request):
        serializer = BookingCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        restaurant = get_object_or_404(Restaurant, pk=data['restaurant_id'])

        table = None
        if data.get('table_id'):
            table = Table.objects.filter(pk=data['table_id'], restaurant=restaurant).first()

        customer_name = data.get('customer_name') or 'Guest'
        customer = get_or_create_customer(customer_name, data.get('customer_email'), data.get('customer_phone'))

        booking = Booking.objects.create(
            restaurant=restaurant,
            table=table,
            customer=customer,
            customer_name=customer_name,
            customer_email=data.get('customer_email') or '',
            customer_phone=data.get('customer_phone') or '',
            date=data['date'],
            time=data['time'],
            guests=data['guests'],
            charge=data.get('charge', 0),
            preordered=data.get('preordered', False),
            payment_method=data.get('payment_method'),
        )

        for item in data.get('preorder_items', []):
            PreOrderItem.objects.create(booking=booking, name=item['name'], price=item['price'], quantity=item['qty'])

        if table:
            table.status = 'booked'
            table.save()

        return Response({
            'success': True,
            'booking': {
                'id': booking.id, 'bookingId': booking.booking_id,
                'restaurantName': restaurant.name, 'date': booking.date, 'time': booking.time,
                'guests': booking.guests,
                'tableId': table.table_number if table else '',
                'tableType': table.table_type if table else '',
                'tableSeats': table.seats if table else booking.guests,
                'charge': booking.charge, 'preordered': booking.preordered,
                'paymentMethod': booking.payment_method, 'status': booking.status,
            }
        }, status=http_status.HTTP_201_CREATED)


class MyBookingsView(APIView):
    def get(self, request):
        ids_param = request.query_params.get('ids', '')
        ids = [i.strip() for i in ids_param.split(',') if i.strip()]
        if not ids:
            return Response([])
        bookings = Booking.objects.filter(booking_id__in=ids).select_related('restaurant', 'table').order_by('-created_at')
        return Response(BookingListSerializer(bookings, many=True).data)


class CancelBookingView(APIView):
    def post(self, request):
        booking_id = request.data.get('booking_id')
        booking = get_object_or_404(Booking, booking_id=booking_id)
        booking.status = 'cancelled'
        booking.save()
        if booking.table:
            booking.table.status = 'available'
            booking.table.save()
        return Response({'success': True})


class OwnerDashboardView(APIView):
    def get(self, request):
        restaurant_id = request.query_params.get('restaurant_id', 1)
        restaurant = get_object_or_404(Restaurant, pk=restaurant_id)
        today = timezone.localdate().isoformat()

        todays_bookings_qs = Booking.objects.filter(restaurant=restaurant, date=today).exclude(status='cancelled')
        todays_bookings_count = todays_bookings_qs.count()

        now = timezone.now()
        month_start = now.replace(day=1).date().isoformat()
        revenue_this_month = sum(
            c or 0 for c in Booking.objects.filter(restaurant=restaurant, date__gte=month_start)
            .exclude(status='cancelled').values_list('charge', flat=True)
        )

        tables = restaurant.tables.all()
        tables_total = tables.count()
        tables_available = tables.filter(status='available').count()
        pending_reservations = Booking.objects.filter(restaurant=restaurant, status='upcoming').count()

        reservations_today = [
            {
                'booking_id': b.booking_id, 'customer_name': b.customer_name, 'time': b.time,
                'table_label': f"{b.table.table_number} ({b.table.table_type})" if b.table else "N/A",
                'status': b.status, 'preordered': b.preordered,
            }
            for b in todays_bookings_qs.select_related('table').order_by('time')
        ]

        status_counts = {
            'available': tables.filter(status='available').count(),
            'booked': tables.filter(status='booked').count(),
            'maintenance': tables.filter(status='maintenance').count(),
        }
        table_status_summary = [
            {'key': 'available', 'label': 'Available', 'count': status_counts['available'], 'dot': 'bg-emerald-500'},
            {'key': 'booked', 'label': 'Booked / Occupied', 'count': status_counts['booked'], 'dot': 'bg-blue-500'},
            {'key': 'maintenance', 'label': 'Maintenance', 'count': status_counts['maintenance'], 'dot': 'bg-slate-300'},
        ]

        tables_list = [
            {'id': t.id, 'table_number': t.table_number, 'table_type': t.table_type, 'seats': t.seats, 'status': t.status}
            for t in tables.order_by('table_number')
        ]

        preorders_today = []
        for b in todays_bookings_qs.filter(preordered=True).prefetch_related('preorder_items'):
            item_count = sum(i.quantity or 0 for i in b.preorder_items.all())
            if item_count > 0:
                preorders_today.append({'customer_name': b.customer_name, 'booking_id': b.booking_id, 'item_count': item_count})

        return Response({
            'restaurant_id': restaurant.id, 'restaurant_name': restaurant.name,
            'stats': {
                'todays_bookings': todays_bookings_count, 'revenue_this_month': revenue_this_month,
                'tables_available': tables_available, 'tables_total': tables_total,
                'pending_reservations': pending_reservations,
            },
            'reservations_today': reservations_today,
            'table_status_summary': table_status_summary,
            'tables': tables_list,
            'preorders_today': preorders_today,
        })


class OwnerBookingDetailView(APIView):
    """
    GET /api/owner/bookings/<booking_id>/ — Owner Dashboard আর Admin Bookings
    দুটোই এই একই endpoint reuse করে (কোনো restriction নেই, booking_id দিয়ে খোঁজে)।
    """

    def get(self, request, booking_id):
        booking = get_object_or_404(Booking.objects.select_related('restaurant', 'table'), booking_id=booking_id)
        preorder_items = [{'name': i.name, 'price': i.price, 'quantity': i.quantity} for i in booking.preorder_items.all()]
        return Response({
            'booking_id': booking.booking_id, 'customer_name': booking.customer_name,
            'customer_phone': booking.customer_phone, 'customer_email': booking.customer_email,
            'restaurant_name': booking.restaurant.name, 'date': booking.date, 'time': booking.time,
            'guests': booking.guests,
            'table_label': f"{booking.table.table_number} ({booking.table.table_type})" if booking.table else "N/A",
            'status': booking.status, 'charge': booking.charge, 'preordered': booking.preordered,
            'preorder_items': preorder_items, 'payment_method': booking.payment_method,
        })


# ============================================================
# ADMIN — DASHBOARD OVERVIEW
# ============================================================

class AdminDashboardStatsView(APIView):
    """GET /api/admin/dashboard-stats/"""

    def get(self, request):
        now = timezone.now()
        month_start = now.replace(day=1).date().isoformat()

        total_restaurants = Restaurant.objects.filter(status='Active').count()
        pending_approvals = RestaurantApplication.objects.filter(status='pending').count()
        total_customers = Customer.objects.count()
        total_bookings_all_time = Booking.objects.exclude(status='cancelled').count()
        total_revenue = sum(c or 0 for c in Booking.objects.exclude(status='cancelled').values_list('charge', flat=True))

        month_bookings = Booking.objects.filter(date__gte=month_start)
        booking_report = {
            'total': month_bookings.count(),
            'confirmed': month_bookings.filter(status__in=['upcoming', 'completed']).count(),
            'cancelled': month_bookings.filter(status='cancelled').count(),
            'pending': month_bookings.filter(status='upcoming').count(),
        }

        payment_rows = (
            month_bookings.exclude(status='cancelled').exclude(payment_method__isnull=True).exclude(payment_method='')
            .values_list('payment_method', 'charge')
        )
        payment_summary = {}
        for method, charge in payment_rows:
            if method not in payment_summary:
                payment_summary[method] = {'transactions': 0, 'amount': 0}
            payment_summary[method]['transactions'] += 1
            payment_summary[method]['amount'] += (charge or 0)

        return Response({
            'total_restaurants': total_restaurants,
            'pending_approval_count': pending_approvals,
            'total_customers': total_customers,
            'total_bookings': total_bookings_all_time,
            'total_revenue': total_revenue,
            'booking_report': booking_report,
            'payment_summary': [
                {'method': k, 'transactions': v['transactions'], 'amount': v['amount']}
                for k, v in payment_summary.items()
            ],
        })


class AdminBookingsListView(APIView):
    """GET /api/admin/bookings/?q=...&status=upcoming"""

    def get(self, request):
        qs = Booking.objects.select_related('restaurant').order_by('-created_at')
        q = request.query_params.get('q')
        status_filter = request.query_params.get('status')

        if q:
            qs = qs.filter(Q(booking_id__icontains=q) | Q(customer_name__icontains=q) | Q(restaurant__name__icontains=q))
        if status_filter and status_filter != 'all':
            qs = qs.filter(status=status_filter)

        return Response(AdminBookingListSerializer(qs, many=True).data)


# ============================================================
# ADMIN — CUSTOMER MANAGEMENT
# ============================================================

class AdminCustomersListView(APIView):
    """GET /api/admin/customers/?q=..."""

    def get(self, request):
        qs = Customer.objects.all().order_by('-created_at')
        q = request.query_params.get('q')
        if q:
            qs = qs.filter(Q(name__icontains=q) | Q(email__icontains=q))

        result = []
        for c in qs:
            bookings = c.bookings.all()
            result.append({
                'id': c.id, 'name': c.name, 'email': c.email or '-', 'phone': c.phone,
                'total_bookings': bookings.count(),
                'member_since': c.created_at.date().isoformat(),
                'status': c.status,
            })
        return Response(result)


class AdminCustomerDetailView(APIView):
    """GET /api/admin/customers/<pk>/ — customer profile modal-এর জন্য।"""

    def get(self, request, pk):
        customer = get_object_or_404(Customer, pk=pk)
        recent = customer.bookings.select_related('restaurant').order_by('-created_at')[:5]
        return Response({
            'id': customer.id, 'name': customer.name, 'email': customer.email or '-',
            'phone': customer.phone or '-', 'total_bookings': customer.bookings.count(),
            'member_since': customer.created_at.date().isoformat(), 'status': customer.status,
            'recent_bookings': [
                {'restaurant': b.restaurant.name, 'date': b.date} for b in recent
            ],
        })


class AdminCustomerToggleStatusView(APIView):
    """POST /api/admin/customers/<pk>/toggle-status/"""

    def post(self, request, pk):
        customer = get_object_or_404(Customer, pk=pk)
        customer.status = 'suspended' if customer.status == 'active' else 'active'
        customer.save()
        return Response({'success': True, 'status': customer.status})