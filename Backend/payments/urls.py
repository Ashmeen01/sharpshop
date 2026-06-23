from django.urls import path
from . import views

app_name = 'payments'

urlpatterns = [

    # ─── Payment Core ─────────────────────────────────────────────────────────
    path('initialize/',             views.initialize_payment,   name='payment-initialize'),
    path('verify/',                 views.verify_payment,        name='payment-verify'),
    path('retry/',                  views.retry_payment,         name='payment-retry'),

    # ─── Subscription Flow ────────────────────────────────────────────────────
    path('subscription/initiate/',  views.subscription_initiate, name='subscription-initiate'),

    # ─── Order Payment Flow ───────────────────────────────────────────────────
    path('order/initiate/',         views.order_initiate,        name='order-initiate'),

    # ─── Payment List / Detail / History ─────────────────────────────────────
    path('',                        views.payment_list,          name='payment-list'),
    path('<int:payment_id>/',        views.payment_detail,        name='payment-detail'),
    path('history/',                views.payment_history,       name='payment-history'),

    # ─── PDF Receipt ─────────────────────────────────────────────────────────
    path('<int:payment_id>/receipt/', views.payment_receipt,     name='payment-receipt'),

    # ─── Webhooks ─────────────────────────────────────────────────────────────
    path('webhooks/monnify/',       views.webhook_monnify,       name='webhook-monnify'),
    path('webhooks/opay/',          views.webhook_opay,          name='webhook-opay'),

    # ─── Refunds ──────────────────────────────────────────────────────────────
    path('refunds/',                    views.refund_list,       name='refund-list'),
    path('refunds/request/',            views.refund_request,    name='refund-request'),
    path('refunds/<int:refund_id>/',    views.refund_detail,     name='refund-detail'),
    path('refunds/<int:refund_id>/approve/', views.refund_approve, name='refund-approve'),
    path('refunds/<int:refund_id>/reject/',  views.refund_reject,  name='refund-reject'),

    # ─── Admin ────────────────────────────────────────────────────────────────
    path('admin/dashboard/',                        views.admin_dashboard,           name='admin-dashboard'),
    path('admin/verify-manual/<str:reference>/',    views.admin_verify_manual,       name='admin-verify-manual'),
    path('admin/list/',                             views.admin_list_manual_payments, name='admin-manual-payments'),
    path('admin/sandbox/trigger/',                  views.sandbox_trigger,           name='sandbox-trigger'),
    path('admin/webhooks/',                         views.admin_webhook_logs,        name='admin-webhooks'),
]
