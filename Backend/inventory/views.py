from rest_framework import status, permissions
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.db import transaction
from .models import ShopCustomer, ShopSale, ShopSaleItem, ShopPayment
from .serializers import ShopCustomerSerializer, ShopSaleSerializer, ShopPaymentSerializer
from vendors.models import Vendor


def get_vendor(user):
    """Return the vendor profile for the current user, or None."""
    if user.is_staff:
        return None  # admin has no vendor; must specify
    return getattr(user, 'vendor_profile', None)


# ─────────────────────────────────────────────
#  CUSTOMERS
# ─────────────────────────────────────────────

@api_view(['GET', 'POST'])
@permission_classes([permissions.IsAuthenticated])
def customer_list_create(request):
    vendor = get_vendor(request.user)
    if not vendor and not request.user.is_staff:
        return Response({'error': 'Vendor profile required'}, status=403)

    if request.method == 'GET':
        if request.user.is_staff:
            vendor_id = request.query_params.get('vendor_id')
            customers = ShopCustomer.objects.filter(vendor_id=vendor_id) if vendor_id else ShopCustomer.objects.all()
        else:
            customers = ShopCustomer.objects.filter(vendor=vendor)
        serializer = ShopCustomerSerializer(customers, many=True)
        return Response(serializer.data)

    # POST – create customer
    serializer = ShopCustomerSerializer(data=request.data)
    if serializer.is_valid():
        serializer.save(vendor=vendor)
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=400)


@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes([permissions.IsAuthenticated])
def customer_detail(request, customer_id):
    vendor = get_vendor(request.user)
    customer = get_object_or_404(ShopCustomer, id=customer_id)

    if not request.user.is_staff and customer.vendor != vendor:
        return Response({'error': 'Unauthorized'}, status=403)

    if request.method == 'GET':
        return Response(ShopCustomerSerializer(customer).data)

    if request.method == 'PUT':
        serializer = ShopCustomerSerializer(customer, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=400)

    if request.method == 'DELETE':
        customer.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ─────────────────────────────────────────────
#  SALES
# ─────────────────────────────────────────────

@api_view(['GET', 'POST'])
@permission_classes([permissions.IsAuthenticated])
def sale_list_create(request):
    vendor = get_vendor(request.user)

    if request.method == 'GET':
        if request.user.is_staff:
            sales = ShopSale.objects.all()
        else:
            sales = ShopSale.objects.filter(vendor=vendor)

        customer_id = request.query_params.get('customer_id')
        if customer_id:
            sales = sales.filter(customer_id=customer_id)

        serializer = ShopSaleSerializer(sales, many=True)
        return Response(serializer.data)

    # POST – create a sale
    if not vendor and not request.user.is_staff:
        return Response({'error': 'Vendor profile required'}, status=403)

    data = request.data
    items_data = data.get('items', [])

    if not items_data:
        return Response({'error': 'Sale must have at least one item'}, status=400)

    with transaction.atomic():
        # Calculate total from items
        total = sum(
            float(item.get('unit_price', 0)) * int(item.get('quantity', 1))
            for item in items_data
        )
        discount = float(data.get('discount', 0))
        amount_paid = float(data.get('amount_paid', 0))
        net_total = total - discount

        customer_id = data.get('customer')
        customer = None
        if customer_id:
            customer = get_object_or_404(ShopCustomer, id=customer_id)

        sale = ShopSale.objects.create(
            vendor=vendor,
            customer=customer,
            customer_name=customer.name if customer else data.get('customer_name', 'Walk-in'),
            total_amount=net_total,
            amount_paid=amount_paid,
            discount=discount,
            payment_method=data.get('payment_method', 'cash'),
            notes=data.get('notes', ''),
        )

        for item in items_data:
            ShopSaleItem.objects.create(
                sale=sale,
                product_id=item.get('product') or None,
                product_name=item.get('product_name', ''),
                quantity=int(item.get('quantity', 1)),
                unit_price=float(item.get('unit_price', 0)),
            )

        # Update customer balance (positive balance = they owe money)
        if customer:
            balance_due = net_total - amount_paid
            customer.balance += balance_due
            customer.save()

    return Response(ShopSaleSerializer(sale).data, status=status.HTTP_201_CREATED)


# ─────────────────────────────────────────────
#  PAYMENTS
# ─────────────────────────────────────────────

@api_view(['GET', 'POST'])
@permission_classes([permissions.IsAuthenticated])
def payment_list_create(request):
    vendor = get_vendor(request.user)

    if request.method == 'GET':
        if request.user.is_staff:
            payments = ShopPayment.objects.all()
        else:
            payments = ShopPayment.objects.filter(vendor=vendor)

        customer_id = request.query_params.get('customer_id')
        if customer_id:
            payments = payments.filter(customer_id=customer_id)

        serializer = ShopPaymentSerializer(payments, many=True)
        return Response(serializer.data)

    # POST – record a payment
    if not vendor and not request.user.is_staff:
        return Response({'error': 'Vendor profile required'}, status=403)

    customer_id = request.data.get('customer')
    customer = get_object_or_404(ShopCustomer, id=customer_id)

    if not request.user.is_staff and customer.vendor != vendor:
        return Response({'error': 'Unauthorized'}, status=403)

    amount = float(request.data.get('amount', 0))

    with transaction.atomic():
        payment = ShopPayment.objects.create(
            vendor=vendor,
            customer=customer,
            amount=amount,
            payment_method=request.data.get('payment_method', 'cash'),
            notes=request.data.get('notes', ''),
        )
        # Reduce customer balance
        customer.balance -= amount
        customer.save()

    return Response(ShopPaymentSerializer(payment).data, status=status.HTTP_201_CREATED)


# ─────────────────────────────────────────────
#  DEBTORS
# ─────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def debtor_list(request):
    vendor = get_vendor(request.user)
    if request.user.is_staff:
        debtors = ShopCustomer.objects.filter(balance__gt=0)
    else:
        debtors = ShopCustomer.objects.filter(vendor=vendor, balance__gt=0)
    serializer = ShopCustomerSerializer(debtors, many=True)
    return Response(serializer.data)


# ─────────────────────────────────────────────
#  SUMMARY STATS
# ─────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def inventory_summary(request):
    vendor = get_vendor(request.user)
    if not vendor:
        return Response({'error': 'Vendor profile required'}, status=403)

    customers = ShopCustomer.objects.filter(vendor=vendor)
    sales = ShopSale.objects.filter(vendor=vendor)
    debtors = customers.filter(balance__gt=0)
    total_revenue = sum(s.amount_paid for s in sales)
    total_debt = sum(c.balance for c in debtors)

    return Response({
        'total_customers': customers.count(),
        'total_sales': sales.count(),
        'total_revenue': float(total_revenue),
        'total_debtors': debtors.count(),
        'total_debt': float(total_debt),
    })
