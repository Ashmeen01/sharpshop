import logging
from io import BytesIO
from django.http import HttpResponse
from django.utils import timezone
from reports.pdf_branding import (
    get_vendor_branding, build_pdf_header, NumberedCanvas, format_price,
    BRAND_PRIMARY, BRAND_ACCENT, TEXT_DARK, TEXT_MUTED, BORDER_COLOR, LIGHT_BG,
    SUCCESS_GREEN, FAILED_RED, WHITE
)

logger = logging.getLogger(__name__)

def generate_pdf_receipt(payment):
    """
    Generates a redesigned, branded PDF receipt for the given Payment instance.
    """
    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib.units import cm, mm
        from reportlab.platypus import (
            SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
        )
        from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
    except ImportError:
        logger.error("[Receipt] reportlab is not installed.")
        raise ImportError("reportlab is required for PDF receipt generation.")

    buffer = BytesIO()

    # Determine margin sizes (12mm standard matching pdf_branding)
    margin = 12 * mm
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=margin,
        leftMargin=margin,
        topMargin=12 * mm,
        bottomMargin=32 * mm,
        title=f"Receipt_{payment.reference if hasattr(payment, 'reference') else payment.id}"
    )

    # ── Resolve Vendor & Branding ───────────────────────────────────────────
    vendor = payment.vendor or (payment.order.vendor if payment.order else None) or (payment.subscription.vendor if payment.subscription else None)
    store_name, store_address, store_phone, store_email, logo_path, store_website, store_tagline = get_vendor_branding(vendor)

    # Assign branding attributes to doc so NumberedCanvas footer can retrieve them dynamically
    doc.store_name = store_name
    doc.store_phone = store_phone

    # ── Styles ────────────────────────────────────────────────────────────────
    styles = getSampleStyleSheet()

    doc_title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=18,
        leading=22,
        textColor=BRAND_PRIMARY,
        alignment=TA_LEFT,
        spaceAfter=4,
    )

    section_label = ParagraphStyle(
        'SectionLabel',
        fontSize=8,
        fontName='Helvetica-Bold',
        textColor=TEXT_MUTED,
        alignment=TA_LEFT,
        spaceBefore=2,
    )

    cell_value = ParagraphStyle(
        'CellValue',
        fontSize=9.5,
        fontName='Helvetica',
        textColor=TEXT_DARK,
        alignment=TA_LEFT,
    )

    cell_value_bold = ParagraphStyle(
        'CellValueBold',
        fontSize=10,
        fontName='Helvetica-Bold',
        textColor=TEXT_DARK,
        alignment=TA_LEFT,
    )

    badge_style = ParagraphStyle(
        'BadgeText',
        fontSize=9,
        fontName='Helvetica-Bold',
        textColor=WHITE,
        alignment=TA_CENTER,
    )

    amount_label_style = ParagraphStyle(
        'AmtLabel',
        fontSize=10,
        fontName='Helvetica-Bold',
        textColor=WHITE,
        alignment=TA_LEFT,
    )

    amount_value_style = ParagraphStyle(
        'AmtValue',
        fontSize=18,
        fontName='Helvetica-Bold',
        textColor=WHITE,
        alignment=TA_RIGHT,
    )

    # ── Helpers ───────────────────────────────────────────────────────────────
    def label(text):
        return Paragraph(text.upper(), section_label)

    def value(text, bold=False):
        s = cell_value_bold if bold else cell_value
        return Paragraph(str(text), s)

    # ── Data Resolution ───────────────────────────────────────────────────────
    user = payment.user
    customer_name = getattr(user, 'full_name', None) or (f"{user.first_name} {user.last_name}".strip()) or user.email.split('@')[0]
    customer_email = user.email

    order_display = 'N/A'
    if payment.order:
        order_display = f"ORD-{str(payment.order.id).zfill(5)}"

    sub_display = 'N/A'
    if payment.subscription and payment.subscription.plan:
        sub_display = payment.subscription.plan.name

    paid_at = payment.paid_at or payment.updated_at or timezone.now()
    paid_at_str = paid_at.strftime('%d %B %Y, %I:%M %p')

    status_color = SUCCESS_GREEN if payment.status in ('SUCCESS', 'Success') else FAILED_RED

    type_label_map = {
        'ORDER_PAYMENT': 'Order Payment',
        'SUBSCRIPTION_PAYMENT': 'Subscription Payment',
        'order': 'Order Payment',
        'subscription': 'Subscription Payment',
    }
    type_label = type_label_map.get(payment.payment_type, payment.payment_type)

    # Format price: no currency symbol (₦) as per Phase 3 Total Section rules
    amount_str = format_price(payment.amount)

    story = []

    # 1. Header (Dynamic Store Logo on left, Software Logo on right)
    build_pdf_header(story, store_name, store_address, store_phone, store_email, logo_path, doc.width)

    # 2. Document Title
    story.append(Paragraph('PAYMENT RECEIPT', doc_title_style))
    story.append(Spacer(1, 2 * mm))

    # 3. Status Badge (Dynamic color based on status)
    status_badge_table = Table(
        [[Paragraph(f'STATUS: {payment.status.upper()}', badge_style)]],
        colWidths=[4.2 * cm]
    )
    status_badge_table.setStyle(TableStyle([
        ('BACKGROUND',     (0, 0), (-1, -1), status_color),
        ('TOPPADDING',     (0, 0), (-1, -1), 5),
        ('BOTTOMPADDING',  (0, 0), (-1, -1), 5),
        ('ROUNDEDCORNERS', [4]),
    ]))
    story.append(status_badge_table)
    story.append(Spacer(1, 5 * mm))

    # 4. Details Grid (Modern clean borders and paddings)
    grid_data = [
        [label('Customer'),        value(customer_name),                 label('Email'),           value(customer_email)],
        [label('Reference'),       value(payment.reference, bold=True),  label('Payment Type'),    value(type_label)],
        [label('Gateway'),         value(payment.gateway),               label('Payment Method'),  value(payment.payment_method or 'N/A')],
        [label('Order Ref'),       value(order_display),                 label('Subscription'),    value(sub_display)],
        [label('Payment Date'),    value(paid_at_str),                   label('Currency'),        value(payment.currency)],
    ]

    col_w = doc.width / 4.0
    grid = Table(grid_data, colWidths=[col_w - 15*mm, col_w + 15*mm, col_w - 15*mm, col_w + 15*mm])
    grid.setStyle(TableStyle([
        ('BACKGROUND',    (0, 0), (0, -1), LIGHT_BG),
        ('BACKGROUND',    (2, 0), (2, -1), LIGHT_BG),
        ('TOPPADDING',    (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ('LEFTPADDING',   (0, 0), (-1, -1), 8),
        ('RIGHTPADDING',  (0, 0), (-1, -1), 8),
        ('GRID',          (0, 0), (-1, -1), 0.5, BORDER_COLOR),
        ('VALIGN',        (0, 0), (-1, -1), 'MIDDLE'),
    ]))
    story.append(grid)
    story.append(Spacer(1, 6 * mm))

    # 5. Amount Paid Banner
    amount_data = [
        [
            Paragraph('TOTAL AMOUNT PAID', amount_label_style),
            Paragraph(amount_str, amount_value_style),
        ]
    ]
    amount_table = Table(amount_data, colWidths=[doc.width * 0.5, doc.width * 0.5])
    amount_table.setStyle(TableStyle([
        ('BACKGROUND',    (0, 0), (-1, -1), BRAND_PRIMARY),
        ('TOPPADDING',    (0, 0), (-1, -1), 12),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 12),
        ('LEFTPADDING',   (0, 0), (-1, -1), 16),
        ('RIGHTPADDING',  (0, 0), (-1, -1), 16),
        ('VALIGN',        (0, 0), (-1, -1), 'MIDDLE'),
        ('ROUNDEDCORNERS', [6]),
    ]))
    story.append(amount_table)
    story.append(Spacer(1, 15 * mm))

    # 6. Build PDF document using NumberedCanvas
    doc.build(story, canvasmaker=NumberedCanvas)
    buffer.seek(0)

    filename = f"Payment_Receipt_{payment.reference}.pdf"
    response = HttpResponse(buffer.read(), content_type='application/pdf')
    response['Content-Disposition'] = f'attachment; filename="{filename}"'
    return response
