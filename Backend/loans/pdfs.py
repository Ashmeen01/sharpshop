import io
import os
import textwrap
from decimal import Decimal
from reportlab.pdfgen import canvas
from reportlab.lib.units import mm, inch
from reportlab.lib.colors import HexColor
from reportlab.platypus import SimpleDocTemplate, Table as RLTable, TableStyle as RLTableStyle, Spacer, Paragraph, Image as RLImage
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors as rl_colors
from reportlab.lib.styles import ParagraphStyle
from django.http import FileResponse
from django.shortcuts import get_object_or_404
from rest_framework.decorators import api_view, permission_classes
from rest_framework import permissions
from vendors.utils import get_vendor
from .models import LoanTransaction, LoanRepayment
import pytz

_BRAND_COLOR = HexColor('#042D53')

def format_currency(amount):
    return f"N{float(amount):,.0f}"

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def generate_loan_receipt(request, pk):
    vendor = get_vendor(request.user)
    loan = get_object_or_404(LoanTransaction, pk=pk, vendor=vendor)
    borrower = loan.borrower
    
    buffer = io.BytesIO()
    height = 135 * mm
    width = 80 * mm
    c = canvas.Canvas(buffer, pagesize=(width, height))
    c.setTitle(f"Loan Disbursement - {borrower.full_name}")
    
    y = height - 10 * mm
    center_x = width / 2.0
    
    staff_name = loan.created_by.full_name if loan.created_by else "System"
    
    store_name = vendor.business_name
    try:
        if hasattr(vendor, 'shop') and vendor.shop.shop_name:
            store_name = vendor.shop.shop_name
    except:
        pass

    brand_color = HexColor('#042D53')
    c.setFillColor(brand_color)
    c.setFont("Helvetica-Bold", 12)
    c.drawCentredString(center_x, y, store_name.upper()[:30])
    c.setFillColorRGB(0, 0, 0)
    y -= 5 * mm
    
    c.setFont("Helvetica", 10)
    address = vendor.address or "No Address Provided"
    lines = textwrap.wrap(address, width=35)
    for line in lines:
        c.drawCentredString(center_x, y, line)
        y -= 4 * mm

    phone = vendor.phone or "No Phone Provided"
    c.drawCentredString(center_x, y, f"{phone}")
    y -= 4 * mm
    
    c.setLineWidth(0.5)
    c.setDash(2, 2)
    c.line(2*mm, y, 78*mm, y)
    c.setDash()
    y -= 6 * mm
    
    c.setFont("Helvetica-Bold", 10)
    c.drawString(4*mm, y, "Borrower:")
    c.setFont("Helvetica", 10)
    c.drawString(24*mm, y, borrower.full_name)
    y -= 5 * mm
    
    c.setFont("Helvetica-Bold", 10)
    c.drawString(4*mm, y, "Phone:")
    c.setFont("Helvetica", 10)
    c.drawString(24*mm, y, borrower.phone_number)
    y -= 8 * mm
    
    c.setFont("Helvetica-Bold", 10)
    c.drawString(4*mm, y, "Loan Ref:")
    c.setFont("Helvetica", 10)
    c.drawString(24*mm, y, str(loan.transaction_reference))
    y -= 5 * mm
    
    c.setFont("Helvetica-Bold", 10)
    c.drawString(4*mm, y, "Date:")
    c.setFont("Helvetica", 10)
    c.drawString(24*mm, y, loan.date_given.strftime('%d-%b-%Y'))
    y -= 5 * mm
    
    c.setFont("Helvetica-Bold", 10)
    c.drawString(4*mm, y, "Source:")
    c.setFont("Helvetica", 10)
    c.drawString(24*mm, y, loan.account_removed_from.name)
    y -= 5 * mm
    
    c.setFont("Helvetica-Bold", 10)
    c.drawString(4*mm, y, "Staff:")
    c.setFont("Helvetica", 10)
    c.drawString(24*mm, y, staff_name.title())
    y -= 6 * mm
    
    box_height = 20 * mm
    y -= box_height
    box_startY = y
    box_startX = 4 * mm
    box_endX = 76 * mm
    
    c.setDash()
    c.rect(box_startX, box_startY, box_endX - box_startX, box_height, stroke=1, fill=0)
    
    text_y = box_startY + box_height - 6 * mm
    c.setFillColor(brand_color)
    c.setFont("Helvetica-Bold", 10)
    c.drawString(box_startX + 2*mm, text_y, "Loan Amount:")
    c.drawRightString(box_endX - 2*mm, text_y, format_currency(loan.amount_given).replace('N', ''))
    c.setFillColorRGB(0, 0, 0)
    
    text_y -= 6 * mm
    c.setFont("Helvetica", 9)
    c.drawString(box_startX + 2*mm, text_y, "Due Date:")
    c.drawRightString(box_endX - 2*mm, text_y, loan.due_date.strftime('%d-%b-%Y') if loan.due_date else "N/A")
    
    y -= 12 * mm
    c.setFont("Helvetica", 10)
    c.drawString(4*mm, y, "Signature:")
    c.line(24*mm, y, 76*mm, y)
    
    footer_y = 5 * mm
    c.setFillColor(brand_color)
    c.setFont("Helvetica-Oblique", 7)
    c.drawString(4*mm, footer_y, "Kymetra Innovations")
    c.setFillColorRGB(0, 0, 0)
    c.drawRightString(76*mm, footer_y, "08035932192")
    
    c.showPage()
    c.save()
    
    buffer.seek(0)
    filename = f"Loan_Disbursement_{borrower.full_name}_{loan.id}.pdf"
    return FileResponse(buffer, as_attachment=False, filename=filename)

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def generate_repayment_receipt(request, pk):
    vendor = get_vendor(request.user)
    repayment = get_object_or_404(LoanRepayment, pk=pk, loan_transaction__vendor=vendor)
    loan = repayment.loan_transaction
    borrower = loan.borrower
    
    buffer = io.BytesIO()
    height = 135 * mm
    width = 80 * mm
    c = canvas.Canvas(buffer, pagesize=(width, height))
    c.setTitle(f"Loan Repayment - {borrower.full_name}")
    
    y = height - 10 * mm
    center_x = width / 2.0
    
    staff_name = repayment.received_by.full_name if repayment.received_by else "System"
    
    store_name = vendor.business_name
    try:
        if hasattr(vendor, 'shop') and vendor.shop.shop_name:
            store_name = vendor.shop.shop_name
    except:
        pass

    brand_color = HexColor('#042D53')
    c.setFillColor(brand_color)
    c.setFont("Helvetica-Bold", 12)
    c.drawCentredString(center_x, y, store_name.upper()[:30])
    c.setFillColorRGB(0, 0, 0)
    y -= 5 * mm
    
    c.setFont("Helvetica", 10)
    address = vendor.address or "No Address Provided"
    lines = textwrap.wrap(address, width=35)
    for line in lines:
        c.drawCentredString(center_x, y, line)
        y -= 4 * mm

    phone = vendor.phone or "No Phone Provided"
    c.drawCentredString(center_x, y, f"{phone}")
    y -= 4 * mm
    
    c.setLineWidth(0.5)
    c.setDash(2, 2)
    c.line(2*mm, y, 78*mm, y)
    c.setDash()
    y -= 6 * mm
    
    c.setFont("Helvetica-Bold", 10)
    c.drawString(4*mm, y, "Borrower:")
    c.setFont("Helvetica", 10)
    c.drawString(24*mm, y, borrower.full_name)
    y -= 5 * mm
    
    c.setFont("Helvetica-Bold", 10)
    c.drawString(4*mm, y, "Loan Ref:")
    c.setFont("Helvetica", 10)
    c.drawString(24*mm, y, str(loan.transaction_reference))
    y -= 5 * mm
    
    c.setFont("Helvetica-Bold", 10)
    c.drawString(4*mm, y, "Date:")
    c.setFont("Helvetica", 10)
    c.drawString(24*mm, y, repayment.payment_date.strftime('%d-%b-%Y'))
    y -= 5 * mm
    
    c.setFont("Helvetica-Bold", 10)
    c.drawString(4*mm, y, "Method:")
    c.setFont("Helvetica", 10)
    c.drawString(24*mm, y, repayment.payment_method.name)
    y -= 5 * mm
    
    c.setFont("Helvetica-Bold", 10)
    c.drawString(4*mm, y, "Staff:")
    c.setFont("Helvetica", 10)
    c.drawString(24*mm, y, staff_name.title())
    y -= 6 * mm
    
    box_height = 20 * mm
    y -= box_height
    box_startY = y
    box_startX = 4 * mm
    box_endX = 76 * mm
    
    c.setDash()
    c.rect(box_startX, box_startY, box_endX - box_startX, box_height, stroke=1, fill=0)
    
    text_y = box_startY + box_height - 6 * mm
    c.setFillColor(brand_color)
    c.setFont("Helvetica-Bold", 10)
    c.drawString(box_startX + 2*mm, text_y, "Amount Paid:")
    c.drawRightString(box_endX - 2*mm, text_y, format_currency(repayment.amount_paid).replace('N', ''))
    c.setFillColorRGB(0, 0, 0)
    
    text_y -= 6 * mm
    c.setFont("Helvetica", 9)
    c.drawString(box_startX + 2*mm, text_y, "Remaining Bal:")
    c.drawRightString(box_endX - 2*mm, text_y, format_currency(loan.remaining_balance).replace('N', ''))
    
    y -= 12 * mm
    c.setFont("Helvetica", 10)
    c.drawString(4*mm, y, "Signature:")
    c.line(24*mm, y, 76*mm, y)
    
    footer_y = 5 * mm
    c.setFillColor(brand_color)
    c.setFont("Helvetica-Oblique", 7)
    c.drawString(4*mm, footer_y, "Kymetra Innovations")
    c.setFillColorRGB(0, 0, 0)
    c.drawRightString(76*mm, footer_y, "08035932192")
    
    c.showPage()
    c.save()
    
    buffer.seek(0)
    filename = f"Loan_Repayment_{borrower.full_name}_{repayment.id}.pdf"
    return FileResponse(buffer, as_attachment=False, filename=filename)


# ========================= LOAN STATEMENT PDF (A4) =========================

def _get_vendor_branding(vendor):
    """Return (store_name, store_address, store_phone, logo_path)."""
    store_name = vendor.business_name or 'SharpShop'
    store_address = vendor.address or ''
    store_phone = vendor.phone or ''
    logo_path = None
    try:
        if hasattr(vendor, 'shop') and vendor.shop:
            if vendor.shop.shop_name:
                store_name = vendor.shop.shop_name
            if vendor.shop.address:
                store_address = vendor.shop.address
            if vendor.shop.phone:
                store_phone = vendor.shop.phone
            if vendor.shop.logo:
                logo_path = vendor.shop.logo.path
    except Exception:
        pass
    return store_name, store_address, store_phone, logo_path


def _build_loan_pdf_header(elements, store_name, store_address, store_phone, logo_path, available_width):
    """Append logo + business info + divider to elements list."""
    center_style = ParagraphStyle(
        'LoanHeaderCenter', fontName='Helvetica', fontSize=10, leading=15, alignment=1
    )
    header_para = Paragraph(
        f"<b><font size='16'>{store_name.upper()}</font></b><br/>"
        f"<font size='9'>{store_address}</font><br/>"
        f"<font size='9'>Tel: {store_phone}</font>",
        center_style,
    )

    if logo_path and os.path.exists(logo_path):
        logo_img = RLImage(logo_path, width=1.1 * inch, height=1.1 * inch)
        hdr_table = RLTable(
            [[logo_img, header_para, '']],
            colWidths=[1.3 * inch, available_width - 2.6 * inch, 1.3 * inch],
        )
        hdr_table.setStyle(RLTableStyle([
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('ALIGN', (1, 0), (1, 0), 'CENTER'),
            ('LEFTPADDING', (0, 0), (-1, -1), 0),
            ('RIGHTPADDING', (0, 0), (-1, -1), 0),
            ('TOPPADDING', (0, 0), (-1, -1), 0),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ]))
        elements.append(hdr_table)
    else:
        elements.append(header_para)

    divider = RLTable([['']], colWidths=[available_width])
    divider.setStyle(RLTableStyle([
        ('LINEBELOW', (0, 0), (-1, -1), 2, _BRAND_COLOR),
        ('TOPPADDING', (0, 0), (-1, -1), 2),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 0),
    ]))
    elements.append(divider)
    elements.append(Spacer(1, 6 * mm))


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def generate_loan_statement_pdf(request, pk):
    """Generate an A4 professional loan statement PDF for a loan transaction."""
    vendor = get_vendor(request.user)
    if not vendor:
        from rest_framework.response import Response
        return Response({'error': 'Vendor profile required'}, status=403)

    loan = get_object_or_404(LoanTransaction, pk=pk, vendor=vendor)
    borrower = loan.borrower
    repayments = list(loan.repayments.order_by('payment_date'))

    nigeria_tz = pytz.timezone('Africa/Lagos')
    from django.utils import timezone as dj_timezone
    now_str = dj_timezone.now().astimezone(nigeria_tz).strftime('%d-%b-%Y %I:%M %p')

    store_name, store_address, store_phone, logo_path = _get_vendor_branding(vendor)

    # ── Layout
    buffer = io.BytesIO()
    page_w, page_h = A4
    L_MARGIN = R_MARGIN = 12 * mm
    available_w = page_w - L_MARGIN - R_MARGIN

    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=L_MARGIN,
        rightMargin=R_MARGIN,
        topMargin=8 * mm,
        bottomMargin=32 * mm,
    )

    elements = []

    # Header
    _build_loan_pdf_header(elements, store_name, store_address, store_phone, logo_path, available_w)

    # Title
    elements.append(Paragraph(
        "LOAN STATEMENT",
        ParagraphStyle('LoanStmtTitle', fontName='Helvetica-Bold', fontSize=14,
                       alignment=1, spaceAfter=3 * mm),
    ))

    loan_ref = f"LN-{loan.id:03d}"
    elements.append(Paragraph(
        f"Borrower: {borrower.full_name.upper()}  |  Phone: {borrower.phone_number or '-'}  |  Ref: {loan_ref}",
        ParagraphStyle('LoanStmtSub', fontName='Helvetica', fontSize=10.5,
                       alignment=1, textColor=rl_colors.HexColor('#475569'),
                       spaceAfter=2 * mm),
    ))
    elements.append(Paragraph(
        f"As of: {now_str}",
        ParagraphStyle('LoanStmtDate', fontName='Helvetica', fontSize=9,
                       alignment=1, textColor=rl_colors.HexColor('#64748B'),
                       spaceAfter=5 * mm),
    ))
    elements.append(Spacer(1, 4 * mm))

    # ── Table columns (total ≈ 186mm)
    col_widths = [
        6 * mm,   # #
        22 * mm,  # Date
        14 * mm,  # Ref
        32 * mm,  # Staff
        24 * mm,  # Reason
        29 * mm,  # Outflow
        29 * mm,  # Inflow
        30 * mm,  # Balance
    ]

    th = ParagraphStyle('LoanTH', fontName='Helvetica-Bold', fontSize=9, alignment=1,
                        textColor=rl_colors.white)
    tc = ParagraphStyle('LoanTC', fontName='Helvetica', fontSize=9, alignment=1)
    tl = ParagraphStyle('LoanTL', fontName='Helvetica', fontSize=9, alignment=0)
    tr = ParagraphStyle('LoanTR', fontName='Helvetica', fontSize=9, alignment=0)

    table_data = [[
        Paragraph('#', th),
        Paragraph('Date', th),
        Paragraph('Ref', th),
        Paragraph('Staff', th),
        Paragraph('Reason', th),
        Paragraph('Outflow', th),
        Paragraph('Inflow', th),
        Paragraph('Balance', th),
    ]]

    total_outflow = Decimal('0.00')
    total_inflow = Decimal('0.00')
    cumulative_paid = Decimal('0.00')
    row_num = 1

    # Row 1: Loan Disbursement (Outflow)
    staff_name = '-'
    if loan.created_by:
        staff_name = getattr(loan.created_by, 'full_name', '') or loan.created_by.email or '-'

    outflow_val = loan.amount_given
    total_outflow += outflow_val
    running_balance = outflow_val

    table_data.append([
        Paragraph(str(row_num), tc),
        Paragraph(loan.date_given.strftime('%d-%b-%y'), tc),
        Paragraph(loan_ref, tc),
        Paragraph(staff_name, tl),
        Paragraph(loan.description or 'Loan Disbursement', tl),
        Paragraph(f"{outflow_val:,.2f}", tr),
        Paragraph('-', tr),
        Paragraph(f"{running_balance:,.2f}", tr),
    ])

    # Rows 2+: Repayments (Inflow)
    for idx, repay in enumerate(repayments, 1):
        row_num += 1
        rn_ref = f"RN-{idx:03d}"

        repay_staff = '-'
        if repay.received_by:
            repay_staff = getattr(repay.received_by, 'full_name', '') or repay.received_by.email or '-'

        inflow_val = repay.amount_paid
        total_inflow += inflow_val
        cumulative_paid += inflow_val
        running_balance -= inflow_val

        repay_date = repay.payment_date.astimezone(nigeria_tz).strftime('%d-%b-%y') if repay.payment_date else '-'

        table_data.append([
            Paragraph(str(row_num), tc),
            Paragraph(repay_date, tc),
            Paragraph(rn_ref, tc),
            Paragraph(repay_staff, tl),
            Paragraph(repay.notes or 'Loan Repayment', tl),
            Paragraph('-', tr),
            Paragraph(f"{inflow_val:,.2f}", tr),
            Paragraph(f"{running_balance:,.2f}", tr),
        ])

    # Totals row
    tht = ParagraphStyle('LoanTHT', fontName='Helvetica-Bold', fontSize=10, alignment=1)
    trt = ParagraphStyle('LoanTRT', fontName='Helvetica-Bold', fontSize=10, alignment=0)
    table_data.append([
        Paragraph('TOTAL', trt),
        Paragraph('', trt),
        Paragraph('', trt),
        Paragraph('', trt),
        Paragraph('', trt),
        Paragraph(f"{total_outflow:,.2f}", trt),
        Paragraph(f"{total_inflow:,.2f}", trt),
        Paragraph(f"{running_balance:,.2f}", trt),
    ])

    stmt_table = RLTable(table_data, colWidths=col_widths, repeatRows=1)
    n_rows = len(table_data)
    zebra_cmds = [
        ('BACKGROUND', (0, row), (-1, row), HexColor('#F1F5F9'))
        for row in range(2, n_rows - 1, 2)
    ]
    stmt_table.setStyle(RLTableStyle([
        # Header row
        ('BACKGROUND', (0, 0), (-1, 0), _BRAND_COLOR),
        ('LINEBELOW', (0, 0), (-1, 0), 1.5, _BRAND_COLOR),
        # Grid
        ('GRID', (0, 0), (-1, -1), 0.5, HexColor('#CBD5E1')),
        # Totals row
        ('BACKGROUND', (0, -1), (-1, -1), HexColor('#EFF6FF')),
        ('LINEABOVE', (0, -1), (-1, -1), 1, _BRAND_COLOR),
        ('SPAN', (0, -1), (4, -1)),
        # General
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('TOPPADDING', (0, 0), (-1, -1), 8),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
        ('LEFTPADDING', (0, 0), (-1, -1), 4),
        ('RIGHTPADDING', (0, 0), (-1, -1), 4),
        *zebra_cmds,
    ]))

    elements.append(stmt_table)

    # ── Footer drawn on every page
    footer_h = 30
    footer_y = 0

    def _on_page(cvs, d):
        cvs.saveState()
        cvs.setFillColor(_BRAND_COLOR)
        cvs.rect(0, footer_y, page_w, footer_h, stroke=0, fill=1)

        cvs.setFillColor(rl_colors.white)
        cvs.setFont('Helvetica-Bold', 7)
        footer_text = f"{store_name.upper()}  |  {store_address}  |  {store_phone}"
        cvs.drawString(L_MARGIN, footer_y + 16, footer_text)

        cvs.setFont('Helvetica', 7)
        cvs.drawString(L_MARGIN, footer_y + 7,
                       "Developed by Kymetra Innovations phone 08035932192")

        cvs.setFont('Helvetica-Bold', 7.5)
        cvs.drawRightString(page_w - R_MARGIN, footer_y + 12,
                            f"Page {d.page}")
        cvs.setTitle(f"Loan Statement - {borrower.full_name}")
        cvs.restoreState()

    doc.build(elements, onFirstPage=_on_page, onLaterPages=_on_page)

    buffer.seek(0)
    fname = f"Loan_Statement_{borrower.full_name.replace(' ', '_')}_{loan.id}.pdf"
    return FileResponse(buffer, as_attachment=False, filename=fname)


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def loan_daily_report_pdf(request):
    vendor = get_vendor(request.user)
    if not vendor:
        return Response({'error': 'Vendor required'}, status=403)

    # Get optional date range filters
    start_date_str = request.query_params.get('start_date')
    end_date_str = request.query_params.get('end_date')
    
    # Base querysets
    loans_qs = LoanTransaction.objects.filter(vendor=vendor)
    repayments_qs = LoanRepayment.objects.filter(loan_transaction__vendor=vendor)
    
    # Parse date filters
    from datetime import datetime
    from django.utils import timezone
    nigeria_tz = pytz.timezone('Africa/Lagos')
    
    if start_date_str:
        try:
            s_date = datetime.strptime(start_date_str, '%Y-%m-%d').date()
            loans_qs = loans_qs.filter(date_given__gte=s_date)
            repayments_qs = repayments_qs.filter(payment_date__date__gte=s_date)
        except ValueError:
            pass
            
    if end_date_str:
        try:
            e_date = datetime.strptime(end_date_str, '%Y-%m-%d').date()
            loans_qs = loans_qs.filter(date_given__lte=e_date)
            repayments_qs = repayments_qs.filter(payment_date__date__lte=e_date)
        except ValueError:
            pass

    # Group transactions by date
    from collections import defaultdict
    daily_data = defaultdict(lambda: {'loans': [], 'repayments': []})
    
    for l in loans_qs:
        daily_data[l.date_given]['loans'].append(l)
        
    for r in repayments_qs:
        r_date = r.payment_date.astimezone(nigeria_tz).date()
        daily_data[r_date]['repayments'].append(r)
        
    # Sort dates descending
    sorted_dates = sorted(daily_data.keys(), reverse=True)
    
    if not sorted_dates:
        return Response({'error': 'No loan records found to generate report.'}, status=404)

    store_name, store_address, store_phone, logo_path = _get_vendor_branding(vendor)
    
    buffer = io.BytesIO()
    page_w, page_h = A4
    L_MARGIN = R_MARGIN = 12 * mm
    available_w = page_w - L_MARGIN - R_MARGIN
    
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=L_MARGIN,
        rightMargin=R_MARGIN,
        topMargin=8 * mm,
        bottomMargin=32 * mm,
    )
    
    elements = []
    _build_loan_pdf_header(elements, store_name, store_address, store_phone, logo_path, available_w)
    
    now_str = timezone.now().astimezone(nigeria_tz).strftime('%d-%b-%Y %I:%M %p')
    
    elements.append(Paragraph(
        "DAILY LOANS REPORT",
        ParagraphStyle('LoanDailyTitle', fontName='Helvetica-Bold', fontSize=14, alignment=1, spaceAfter=2*mm)
    ))
    elements.append(Paragraph(
        f"Generated At: {now_str}",
        ParagraphStyle('LoanDailySub', fontName='Helvetica', fontSize=10, alignment=1, spaceAfter=6*mm, textColor=rl_colors.HexColor('#475569'))
    ))
    
    th = ParagraphStyle('LoanDailyTH', fontName='Helvetica-Bold', fontSize=8.5, alignment=1, textColor=rl_colors.white)
    tc = ParagraphStyle('LoanDailyTC', fontName='Helvetica', fontSize=9, alignment=1)
    tl = ParagraphStyle('LoanDailyTL', fontName='Helvetica', fontSize=9, alignment=0)
    tr = ParagraphStyle('LoanDailyTR', fontName='Helvetica', fontSize=9, alignment=0)
    ts_left = ParagraphStyle('LoanDailyTSL', fontName='Helvetica-Bold', fontSize=9, alignment=0, textColor=rl_colors.black)
    tr_bold = ParagraphStyle('LoanDailyTRB', fontName='Helvetica-Bold', fontSize=9, alignment=0)
    
    col_widths = [
        8 * mm,   # SN
        24 * mm,  # Type
        32 * mm,  # Borrower
        18 * mm,  # Ref
        28 * mm,  # Staff
        26 * mm,  # Outflow
        25 * mm,  # Inflow
        25 * mm,  # Net
    ]
    # Sum is: 8+24+32+18+28+26+25+25 = 186 mm
    
    g_outflow = Decimal('0.00')
    g_inflow = Decimal('0.00')
    
    for date_val in sorted_dates:
        day_loans = daily_data[date_val]['loans']
        day_repays = daily_data[date_val]['repayments']
        
        elements.append(Paragraph(
            f"<i><b>LOANS ON — {date_val.strftime('%d %B %Y').upper()}</b></i>",
            ParagraphStyle('LoanDateHdr', fontName='Helvetica-BoldOblique', fontSize=12,
                           textColor=rl_colors.HexColor('#042D53'), alignment=0, spaceBefore=6*mm, spaceAfter=3*mm)
        ))
        
        table_data = [[
            Paragraph('SN', th),
            Paragraph('Type', th),
            Paragraph('Borrower', th),
            Paragraph('Ref', th),
            Paragraph('Staff', th),
            Paragraph('Outflow', th),
            Paragraph('Inflow', th),
            Paragraph('Net Balance', th)
        ]]
        
        d_outflow = Decimal('0.00')
        d_inflow = Decimal('0.00')
        row_idx = 1
        
        for loan in day_loans:
            outflow_amt = loan.amount_given
            d_outflow += outflow_amt
            staff_name = '-'
            if loan.created_by:
                staff_name = getattr(loan.created_by, 'full_name', '') or loan.created_by.email or '-'
                
            table_data.append([
                Paragraph(str(row_idx), tc),
                Paragraph('Disbursement', tc),
                Paragraph(loan.borrower.full_name, tl),
                Paragraph(f"LN-{loan.id:03d}", tc),
                Paragraph(staff_name, tl),
                Paragraph(f"{outflow_amt:,.2f}", tr),
                Paragraph('-', tr),
                Paragraph(f"{outflow_amt:,.2f}", tr),
            ])
            row_idx += 1
            
        for repay in day_repays:
            inflow_amt = repay.amount_paid
            d_inflow += inflow_amt
            staff_name = '-'
            if repay.received_by:
                staff_name = getattr(repay.received_by, 'full_name', '') or repay.received_by.email or '-'
                
            rn_ref = f"RN-{repay.id:03d}"
            
            table_data.append([
                Paragraph(str(row_idx), tc),
                Paragraph('Repayment', tc),
                Paragraph(repay.loan_transaction.borrower.full_name, tl),
                Paragraph(rn_ref, tc),
                Paragraph(staff_name, tl),
                Paragraph('-', tr),
                Paragraph(f"{inflow_amt:,.2f}", tr),
                Paragraph(f"-{inflow_amt:,.2f}", tr),
            ])
            row_idx += 1
            
        g_outflow += d_outflow
        g_inflow += d_inflow
        
        net_day = d_outflow - d_inflow
        net_day_str = f"{net_day:,.2f}" if net_day >= 0 else f"-{abs(net_day):,.2f}"
        
        table_data.append([
            Paragraph('TOTAL FOR DAY', ts_left),
            Paragraph('', ts_left),
            Paragraph('', ts_left),
            Paragraph('', ts_left),
            Paragraph('', ts_left),
            Paragraph(f"{d_outflow:,.2f}", tr_bold),
            Paragraph(f"{d_inflow:,.2f}", tr_bold),
            Paragraph(net_day_str, tr_bold)
        ])
        
        tbl = RLTable(table_data, colWidths=col_widths, repeatRows=1)
        tbl.setStyle(RLTableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), _BRAND_COLOR),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('GRID', (0, 0), (-1, -1), 0.5, HexColor('#CBD5E1')),
            ('BACKGROUND', (0, -1), (-1, -1), HexColor('#F1F5F9')),
            ('SPAN', (0, -1), (4, -1)),
            ('TOPPADDING', (0, -1), (-1, -1), 5),
            ('BOTTOMPADDING', (0, -1), (-1, -1), 5),
        ]))
        elements.append(tbl)
        elements.append(Spacer(1, 4 * mm))
        
    elements.append(Spacer(1, 10 * mm))
    elements.append(Paragraph("GRAND SUMMARY (ALL DATES)", 
                              ParagraphStyle('GrandTitle', fontName='Helvetica-Bold', fontSize=12, alignment=1, spaceAfter=4*mm)))
    
    net_grand = g_outflow - g_inflow
    net_grand_str = f"{net_grand:,.2f}" if net_grand >= 0 else f"-{abs(net_grand):,.2f}"
    
    gs_data = [
        [Paragraph("DESCRIPTION", th), Paragraph("TOTAL VALUE", th)],
        [Paragraph("TOTAL DISBURSED (OUTFLOW)", ts_left), Paragraph(f"{g_outflow:,.2f}", tr_bold)],
        [Paragraph("TOTAL REPAYMENTS (INFLOW)", ts_left), Paragraph(f"{g_inflow:,.2f}", tr_bold)],
        [Paragraph("NET CHANGE (PENDING)", ts_left), Paragraph(net_grand_str, tr_bold)],
    ]
    gs_tbl = RLTable(gs_data, colWidths=[available_w*0.6, available_w*0.4])
    gs_tbl.setStyle(RLTableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), _BRAND_COLOR),
        ('GRID', (0, 0), (-1, -1), 0.5, HexColor('#CBD5E1')),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('TOPPADDING', (0, 0), (-1, -1), 8),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
        ('BACKGROUND', (0, 1), (-1, -1), HexColor('#F8FAFC')),
    ]))
    elements.append(gs_tbl)
    
    def _on_page(cvs, d):
        cvs.saveState()
        cvs.setFillColor(_BRAND_COLOR)
        cvs.rect(0, 0, page_w, 30, stroke=0, fill=1)
        cvs.setFillColor(rl_colors.white)
        cvs.setFont('Helvetica-Bold', 7)
        footer_text = f"{store_name.upper()}  |  {store_address}  |  {store_phone}"
        cvs.drawString(L_MARGIN, 16, footer_text)
        cvs.setFont('Helvetica', 7)
        cvs.drawString(L_MARGIN, 7, "Developed by Kymetra Innovations phone 08035932192")
        cvs.setFont('Helvetica-Bold', 7.5)
        cvs.drawRightString(page_w - R_MARGIN, 12, f"Page {d.page}")
        cvs.setTitle("Daily Loans Report")
        cvs.restoreState()
        
    doc.build(elements, onFirstPage=_on_page, onLaterPages=_on_page)
    buffer.seek(0)
    return FileResponse(buffer, as_attachment=False, filename="Daily_Loans_Report.pdf")

