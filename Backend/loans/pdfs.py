import io
import textwrap
from decimal import Decimal
from reportlab.pdfgen import canvas as rl_canvas
from reportlab.lib.units import mm, inch
from reportlab.lib.colors import HexColor
from reportlab.platypus import (
    SimpleDocTemplate, Table as RLTable, TableStyle as RLTableStyle,
    Spacer, Paragraph, Image as RLImage,
)
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors as rl_colors
from reportlab.lib.styles import ParagraphStyle
from django.http import FileResponse
from django.shortcuts import get_object_or_404
from rest_framework.decorators import api_view, permission_classes
from rest_framework import permissions
from rest_framework.response import Response
from vendors.utils import get_vendor
from .models import LoanTransaction, LoanRepayment
import pytz


# ─────────────────────────────────────────────────────────────────────
#  80mm THERMAL LOAN DISBURSEMENT RECEIPT
# ─────────────────────────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def generate_loan_receipt(request, pk):
    vendor = get_vendor(request.user)
    loan = get_object_or_404(LoanTransaction, pk=pk, vendor=vendor)
    borrower = loan.borrower

    from reports.pdf_branding import get_vendor_branding, BRAND_PRIMARY, TEXT_MUTED

    store_name, store_address, store_phone, store_email, logo_path, store_website, store_tagline = get_vendor_branding(vendor)

    nigeria_tz = pytz.timezone('Africa/Lagos')
    staff_name = getattr(loan.created_by, 'full_name', '') or (loan.created_by.email if loan.created_by else 'System')

    # 80mm thermal receipt using SimpleDocTemplate flowables
    RECEIPT_WIDTH  = 80 * mm
    L_PAD = R_PAD  = 4 * mm
    content_w      = RECEIPT_WIDTH - L_PAD - R_PAD

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=(RECEIPT_WIDTH, 600),   # tall enough; will auto-trim
        leftMargin=L_PAD,
        rightMargin=R_PAD,
        topMargin=4 * mm,
        bottomMargin=6 * mm,
        title=f"Receipt_Loan_{loan.transaction_reference}"
    )

    center = ParagraphStyle('RC', fontName='Helvetica-Bold', fontSize=11, alignment=1, textColor=BRAND_PRIMARY)
    sub    = ParagraphStyle('RS', fontName='Helvetica', fontSize=8, alignment=1, textColor=TEXT_MUTED, spaceAfter=1)
    label  = ParagraphStyle('RL', fontName='Helvetica-Bold', fontSize=9, alignment=0)
    value  = ParagraphStyle('RV', fontName='Helvetica', fontSize=9, alignment=2)
    bold_v = ParagraphStyle('RBV', fontName='Helvetica-Bold', fontSize=11, alignment=2, textColor=BRAND_PRIMARY)
    footer_st = ParagraphStyle('RF', fontName='Helvetica-Oblique', fontSize=7, alignment=1, textColor=TEXT_MUTED)

    elements = []

    # Store header
    elements.append(Paragraph(store_name.upper()[:32], center))
    if store_address:
        elements.append(Paragraph(store_address, sub))
    if store_phone:
        elements.append(Paragraph(store_phone, sub))

    # Divider
    elements.append(_thermal_divider(content_w))
    elements.append(Spacer(1, 2 * mm))

    # Title
    elements.append(Paragraph("LOAN DISBURSEMENT", ParagraphStyle('RT', fontName='Helvetica-Bold', fontSize=10, alignment=1, spaceAfter=2*mm)))

    # Details rows
    rows = [
        ("Borrower:", borrower.full_name),
        ("Phone:", borrower.phone_number or "-"),
        ("Loan Ref:", str(loan.transaction_reference)),
        ("Date:", loan.date_given.strftime('%d-%b-%Y')),
        ("Source:", loan.account_removed_from.name if loan.account_removed_from else "-"),
        ("Staff:", staff_name.title()),
    ]
    for lbl, val in rows:
        t = RLTable([[Paragraph(lbl, label), Paragraph(val, value)]], colWidths=[content_w * 0.4, content_w * 0.6])
        t.setStyle(RLTableStyle([
            ('VALIGN', (0, 0), (-1, -1), 'TOP'),
            ('LEFTPADDING', (0, 0), (-1, -1), 0),
            ('RIGHTPADDING', (0, 0), (-1, -1), 0),
            ('TOPPADDING', (0, 0), (-1, -1), 1),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 1),
        ]))
        elements.append(t)

    elements.append(Spacer(1, 3 * mm))
    elements.append(_thermal_divider(content_w))
    elements.append(Spacer(1, 2 * mm))

    # Amount box
    amount_rows = [
        [Paragraph("LOAN AMOUNT", label), Paragraph(f"{float(loan.amount_given):,.2f}", bold_v)],
        [Paragraph("Due Date:", ParagraphStyle('RL2', fontName='Helvetica', fontSize=8, alignment=0)),
         Paragraph(loan.due_date.strftime('%d-%b-%Y') if loan.due_date else "N/A",
                   ParagraphStyle('RV2', fontName='Helvetica', fontSize=8, alignment=2))],
    ]
    amt_tbl = RLTable(amount_rows, colWidths=[content_w * 0.5, content_w * 0.5])
    amt_tbl.setStyle(RLTableStyle([
        ('BOX', (0, 0), (-1, -1), 0.5, BRAND_PRIMARY),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ('LEFTPADDING', (0, 0), (-1, -1), 3),
        ('RIGHTPADDING', (0, 0), (-1, -1), 3),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
    ]))
    elements.append(amt_tbl)

    elements.append(Spacer(1, 4 * mm))

    # Signature line
    sig_tbl = RLTable(
        [[Paragraph("Signature:", label), Paragraph("", value)]],
        colWidths=[content_w * 0.35, content_w * 0.65]
    )
    sig_tbl.setStyle(RLTableStyle([
        ('LINEBELOW', (1, 0), (1, 0), 0.5, rl_colors.black),
        ('LEFTPADDING', (0, 0), (-1, -1), 0),
        ('RIGHTPADDING', (0, 0), (-1, -1), 0),
        ('TOPPADDING', (0, 0), (-1, -1), 0),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 0),
    ]))
    elements.append(sig_tbl)

    elements.append(Spacer(1, 4 * mm))
    elements.append(_thermal_divider(content_w))
    elements.append(Paragraph("Powered by Sharp Shop", footer_st))

    doc.build(elements)
    buffer.seek(0)
    filename = f"Loan_Disbursement_{borrower.full_name}_{loan.id}.pdf"
    return FileResponse(buffer, as_attachment=False, filename=filename)


# ─────────────────────────────────────────────────────────────────────
#  80mm THERMAL LOAN REPAYMENT RECEIPT
# ─────────────────────────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def generate_repayment_receipt(request, pk):
    vendor = get_vendor(request.user)
    repayment = get_object_or_404(LoanRepayment, pk=pk, loan_transaction__vendor=vendor)
    loan = repayment.loan_transaction
    borrower = loan.borrower

    from reports.pdf_branding import get_vendor_branding, BRAND_PRIMARY, TEXT_MUTED

    store_name, store_address, store_phone, store_email, logo_path, store_website, store_tagline = get_vendor_branding(vendor)

    nigeria_tz = pytz.timezone('Africa/Lagos')
    staff_name = getattr(repayment.received_by, 'full_name', '') or (repayment.received_by.email if repayment.received_by else 'System')

    RECEIPT_WIDTH  = 80 * mm
    L_PAD = R_PAD  = 4 * mm
    content_w      = RECEIPT_WIDTH - L_PAD - R_PAD

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=(RECEIPT_WIDTH, 600),
        leftMargin=L_PAD,
        rightMargin=R_PAD,
        topMargin=4 * mm,
        bottomMargin=6 * mm,
        title=f"Receipt_Repayment_{repayment.id}"
    )

    center = ParagraphStyle('RC', fontName='Helvetica-Bold', fontSize=11, alignment=1, textColor=BRAND_PRIMARY)
    sub    = ParagraphStyle('RS', fontName='Helvetica', fontSize=8, alignment=1, textColor=TEXT_MUTED, spaceAfter=1)
    label  = ParagraphStyle('RL', fontName='Helvetica-Bold', fontSize=9, alignment=0)
    value  = ParagraphStyle('RV', fontName='Helvetica', fontSize=9, alignment=2)
    bold_v = ParagraphStyle('RBV', fontName='Helvetica-Bold', fontSize=11, alignment=2, textColor=BRAND_PRIMARY)
    footer_st = ParagraphStyle('RF', fontName='Helvetica-Oblique', fontSize=7, alignment=1, textColor=TEXT_MUTED)

    elements = []

    elements.append(Paragraph(store_name.upper()[:32], center))
    if store_address:
        elements.append(Paragraph(store_address, sub))
    if store_phone:
        elements.append(Paragraph(store_phone, sub))

    elements.append(_thermal_divider(content_w))
    elements.append(Spacer(1, 2 * mm))

    elements.append(Paragraph("LOAN REPAYMENT RECEIPT", ParagraphStyle('RT', fontName='Helvetica-Bold', fontSize=10, alignment=1, spaceAfter=2*mm)))

    rows = [
        ("Borrower:", borrower.full_name),
        ("Loan Ref:", str(loan.transaction_reference)),
        ("Date:", repayment.payment_date.astimezone(nigeria_tz).strftime('%d-%b-%Y')),
        ("Method:", repayment.payment_method.name if repayment.payment_method else "-"),
        ("Staff:", staff_name.title()),
    ]
    for lbl, val in rows:
        t = RLTable([[Paragraph(lbl, label), Paragraph(val, value)]], colWidths=[content_w * 0.4, content_w * 0.6])
        t.setStyle(RLTableStyle([
            ('VALIGN', (0, 0), (-1, -1), 'TOP'),
            ('LEFTPADDING', (0, 0), (-1, -1), 0),
            ('RIGHTPADDING', (0, 0), (-1, -1), 0),
            ('TOPPADDING', (0, 0), (-1, -1), 1),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 1),
        ]))
        elements.append(t)

    elements.append(Spacer(1, 3 * mm))
    elements.append(_thermal_divider(content_w))
    elements.append(Spacer(1, 2 * mm))

    amount_rows = [
        [Paragraph("AMOUNT PAID", label), Paragraph(f"{float(repayment.amount_paid):,.2f}", bold_v)],
        [Paragraph("Remaining Bal:", ParagraphStyle('RL2', fontName='Helvetica', fontSize=8, alignment=0)),
         Paragraph(f"{float(loan.remaining_balance):,.2f}",
                   ParagraphStyle('RV2', fontName='Helvetica', fontSize=8, alignment=2))],
    ]
    amt_tbl = RLTable(amount_rows, colWidths=[content_w * 0.5, content_w * 0.5])
    amt_tbl.setStyle(RLTableStyle([
        ('BOX', (0, 0), (-1, -1), 0.5, BRAND_PRIMARY),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ('LEFTPADDING', (0, 0), (-1, -1), 3),
        ('RIGHTPADDING', (0, 0), (-1, -1), 3),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
    ]))
    elements.append(amt_tbl)

    elements.append(Spacer(1, 4 * mm))

    sig_tbl = RLTable(
        [[Paragraph("Signature:", label), Paragraph("", value)]],
        colWidths=[content_w * 0.35, content_w * 0.65]
    )
    sig_tbl.setStyle(RLTableStyle([
        ('LINEBELOW', (1, 0), (1, 0), 0.5, rl_colors.black),
        ('LEFTPADDING', (0, 0), (-1, -1), 0),
        ('RIGHTPADDING', (0, 0), (-1, -1), 0),
        ('TOPPADDING', (0, 0), (-1, -1), 0),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 0),
    ]))
    elements.append(sig_tbl)

    elements.append(Spacer(1, 4 * mm))
    elements.append(_thermal_divider(content_w))
    elements.append(Paragraph("Powered by Sharp Shop", footer_st))

    doc.build(elements)
    buffer.seek(0)
    filename = f"Loan_Repayment_{borrower.full_name}_{repayment.id}.pdf"
    return FileResponse(buffer, as_attachment=False, filename=filename)


def _thermal_divider(width):
    """Returns a thin horizontal rule table for use in 80mm receipts."""
    d = RLTable([['']], colWidths=[width])
    d.setStyle(RLTableStyle([
        ('LINEBELOW', (0, 0), (-1, -1), 0.5, HexColor('#CBD5E1')),
        ('TOPPADDING', (0, 0), (-1, -1), 0),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 2),
    ]))
    return d


# ─────────────────────────────────────────────────────────────────────
#  A4 LOAN STATEMENT PDF
# ─────────────────────────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def generate_loan_statement_pdf(request, pk):
    """Generate an A4 professional loan statement PDF for a loan transaction."""
    vendor = get_vendor(request.user)
    if not vendor:
        return Response({'error': 'Vendor profile required'}, status=403)

    loan = get_object_or_404(LoanTransaction, pk=pk, vendor=vendor)
    borrower = loan.borrower
    repayments = list(loan.repayments.order_by('payment_date'))

    from reports.pdf_branding import (
        get_vendor_branding, build_pdf_header, NumberedCanvas, format_price,
        BRAND_PRIMARY, TEXT_MUTED, BORDER_COLOR, LIGHT_BG, TEXT_DARK
    )

    store_name, store_address, store_phone, store_email, logo_path, store_website, store_tagline = get_vendor_branding(vendor)

    nigeria_tz = pytz.timezone('Africa/Lagos')
    from django.utils import timezone as dj_timezone
    now_str = dj_timezone.now().astimezone(nigeria_tz).strftime('%d-%b-%Y %I:%M %p')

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
        title=f"Statement_Loan_{loan.transaction_reference}"
    )
    doc.store_name = store_name
    doc.store_phone = store_phone

    elements = []
    build_pdf_header(elements, store_name, store_address, store_phone, store_email, logo_path, available_w)

    loan_ref = f"LN-{loan.id:03d}"

    elements.append(Paragraph(
        "LOAN STATEMENT",
        ParagraphStyle('LoanStmtTitle', fontName='Helvetica-Bold', fontSize=14,
                       alignment=1, spaceAfter=2 * mm, textColor=BRAND_PRIMARY),
    ))
    elements.append(Paragraph(
        f"Borrower: {borrower.full_name.upper()}  |  Phone: {borrower.phone_number or '-'}  |  Ref: {loan_ref}",
        ParagraphStyle('LoanStmtSub', fontName='Helvetica', fontSize=10,
                       alignment=1, textColor=TEXT_MUTED, spaceAfter=2 * mm),
    ))
    elements.append(Paragraph(
        f"As of: {now_str}",
        ParagraphStyle('LoanStmtDate', fontName='Helvetica', fontSize=9,
                       alignment=1, textColor=TEXT_MUTED, spaceAfter=5 * mm),
    ))

    col_widths = [
        6 * mm,   # #
        22 * mm,  # Date
        14 * mm,  # Ref
        35 * mm,  # Staff
        27 * mm,  # Reason
        27 * mm,  # Outflow
        27 * mm,  # Inflow
        28 * mm,  # Balance
    ]

    th = ParagraphStyle('LoanTH', fontName='Helvetica-Bold', fontSize=8.5, alignment=1, textColor=rl_colors.white)
    tc = ParagraphStyle('LoanTC', fontName='Helvetica', fontSize=8.5, alignment=1, textColor=TEXT_DARK)
    tl = ParagraphStyle('LoanTL', fontName='Helvetica', fontSize=8.5, alignment=0, textColor=TEXT_DARK)
    tr = ParagraphStyle('LoanTR', fontName='Helvetica', fontSize=8.5, alignment=2, textColor=TEXT_DARK)
    tr_bold = ParagraphStyle('LoanTRB', fontName='Helvetica-Bold', fontSize=8.5, alignment=2, textColor=TEXT_DARK)

    table_data = [[
        Paragraph('#', th), Paragraph('Date', th), Paragraph('Ref', th),
        Paragraph('Staff', th), Paragraph('Reason', th),
        Paragraph('Outflow', th), Paragraph('Inflow', th), Paragraph('Balance', th),
    ]]

    total_outflow = Decimal('0.00')
    total_inflow  = Decimal('0.00')
    running_balance = Decimal('0.00')
    row_num = 1

    # Row 1: Loan Disbursement (Outflow)
    staff_name = getattr(loan.created_by, 'full_name', '') or (loan.created_by.email if loan.created_by else '-')
    outflow_val = loan.amount_given
    total_outflow += outflow_val
    running_balance += outflow_val

    table_data.append([
        Paragraph(str(row_num), tc),
        Paragraph(loan.date_given.strftime('%d-%b-%y'), tc),
        Paragraph(loan_ref, tc),
        Paragraph(staff_name, tl),
        Paragraph(loan.description or 'Loan Disbursement', tl),
        Paragraph(format_price(outflow_val), tr),
        Paragraph('-', tr),
        Paragraph(format_price(running_balance), tr),
    ])

    # Repayment rows (Inflow)
    for idx, repay in enumerate(repayments, 1):
        row_num += 1
        rn_ref = f"RN-{idx:03d}"
        repay_staff = getattr(repay.received_by, 'full_name', '') or (repay.received_by.email if repay.received_by else '-')
        inflow_val = repay.amount_paid
        total_inflow += inflow_val
        running_balance -= inflow_val
        repay_date = repay.payment_date.astimezone(nigeria_tz).strftime('%d-%b-%y') if repay.payment_date else '-'

        table_data.append([
            Paragraph(str(row_num), tc),
            Paragraph(repay_date, tc),
            Paragraph(rn_ref, tc),
            Paragraph(repay_staff, tl),
            Paragraph(repay.notes or 'Loan Repayment', tl),
            Paragraph('-', tr),
            Paragraph(format_price(inflow_val), tr),
            Paragraph(format_price(running_balance), tr),
        ])

    # Totals row
    tht = ParagraphStyle('LoanTHT', fontName='Helvetica-Bold', fontSize=8.5, alignment=1, textColor=TEXT_DARK)
    table_data.append([
        Paragraph('TOTAL', tht), Paragraph('', tht), Paragraph('', tht),
        Paragraph('', tht), Paragraph('', tht),
        Paragraph(format_price(total_outflow), tr_bold),
        Paragraph(format_price(total_inflow), tr_bold),
        Paragraph(format_price(running_balance), tr_bold),
    ])

    stmt_table = RLTable(table_data, colWidths=col_widths, repeatRows=1)
    stmt_table.setStyle(RLTableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), BRAND_PRIMARY),
        ('GRID', (0, 0), (-1, -1), 0.5, BORDER_COLOR),
        ('BACKGROUND', (0, -1), (-1, -1), LIGHT_BG),
        ('SPAN', (0, -1), (4, -1)),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
    ]))

    elements.append(stmt_table)
    doc.build(elements, canvasmaker=NumberedCanvas)

    buffer.seek(0)
    fname = f"Loan_Statement_{borrower.full_name.replace(' ', '_')}_{loan.id}.pdf"
    return FileResponse(buffer, as_attachment=False, filename=fname)


# ─────────────────────────────────────────────────────────────────────
#  A4 LOAN DAILY REPORT PDF
# ─────────────────────────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def loan_daily_report_pdf(request):
    vendor = get_vendor(request.user)
    if not vendor:
        return Response({'error': 'Vendor required'}, status=403)

    from reports.pdf_branding import (
        get_vendor_branding, build_pdf_header, NumberedCanvas, format_price,
        BRAND_PRIMARY, TEXT_MUTED, BORDER_COLOR, LIGHT_BG, TEXT_DARK
    )

    store_name, store_address, store_phone, store_email, logo_path, store_website, store_tagline = get_vendor_branding(vendor)

    start_date_str = request.query_params.get('start_date')
    end_date_str   = request.query_params.get('end_date')

    loans_qs      = LoanTransaction.objects.filter(vendor=vendor)
    repayments_qs = LoanRepayment.objects.filter(loan_transaction__vendor=vendor)

    from datetime import datetime
    from django.utils import timezone
    nigeria_tz = pytz.timezone('Africa/Lagos')

    if start_date_str:
        try:
            s_date = datetime.strptime(start_date_str, '%Y-%m-%d').date()
            loans_qs      = loans_qs.filter(date_given__gte=s_date)
            repayments_qs = repayments_qs.filter(payment_date__date__gte=s_date)
        except ValueError:
            pass

    if end_date_str:
        try:
            e_date = datetime.strptime(end_date_str, '%Y-%m-%d').date()
            loans_qs      = loans_qs.filter(date_given__lte=e_date)
            repayments_qs = repayments_qs.filter(payment_date__date__lte=e_date)
        except ValueError:
            pass

    from collections import defaultdict
    daily_data = defaultdict(lambda: {'loans': [], 'repayments': []})

    for l in loans_qs:
        daily_data[l.date_given]['loans'].append(l)

    for r in repayments_qs:
        r_date = r.payment_date.astimezone(nigeria_tz).date()
        daily_data[r_date]['repayments'].append(r)

    sorted_dates = sorted(daily_data.keys(), reverse=True)

    if not sorted_dates:
        return Response({'error': 'No loan records found to generate report.'}, status=404)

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
        title="Report_Loan_Portfolio"
    )
    doc.store_name = store_name
    doc.store_phone = store_phone

    elements = []
    build_pdf_header(elements, store_name, store_address, store_phone, store_email, logo_path, available_w)

    now_str = timezone.now().astimezone(nigeria_tz).strftime('%d-%b-%Y %I:%M %p')

    elements.append(Paragraph(
        "DAILY LOANS REPORT",
        ParagraphStyle('LoanDailyTitle', fontName='Helvetica-Bold', fontSize=14, alignment=1, spaceAfter=2*mm, textColor=BRAND_PRIMARY)
    ))
    elements.append(Paragraph(
        f"Generated At: {now_str}",
        ParagraphStyle('LoanDailySub', fontName='Helvetica', fontSize=10, alignment=1, spaceAfter=6*mm, textColor=TEXT_MUTED)
    ))

    th      = ParagraphStyle('LoanDTH',  fontName='Helvetica-Bold', fontSize=8.5, alignment=1, textColor=rl_colors.white)
    tc      = ParagraphStyle('LoanDTC',  fontName='Helvetica', fontSize=8.5, alignment=1, textColor=TEXT_DARK)
    tl      = ParagraphStyle('LoanDTL',  fontName='Helvetica', fontSize=8.5, alignment=0, textColor=TEXT_DARK)
    tr      = ParagraphStyle('LoanDTR',  fontName='Helvetica', fontSize=8.5, alignment=2, textColor=TEXT_DARK)
    ts_left = ParagraphStyle('LoanDTSL', fontName='Helvetica-Bold', fontSize=8.5, alignment=0, textColor=TEXT_DARK)
    tr_bold = ParagraphStyle('LoanDTRB', fontName='Helvetica-Bold', fontSize=8.5, alignment=2, textColor=TEXT_DARK)

    col_widths = [
        8  * mm,  # SN
        24 * mm,  # Type
        32 * mm,  # Borrower
        18 * mm,  # Ref
        28 * mm,  # Staff
        26 * mm,  # Outflow
        25 * mm,  # Inflow
        25 * mm,  # Net
    ]

    g_outflow = Decimal('0.00')
    g_inflow  = Decimal('0.00')

    for date_val in sorted_dates:
        day_loans  = daily_data[date_val]['loans']
        day_repays = daily_data[date_val]['repayments']

        elements.append(Paragraph(
            f"<i><b>LOANS ON — {date_val.strftime('%d %B %Y').upper()}</b></i>",
            ParagraphStyle('LoanDateHdr', fontName='Helvetica-BoldOblique', fontSize=11,
                           textColor=BRAND_PRIMARY, alignment=0, spaceBefore=6*mm, spaceAfter=3*mm)
        ))

        table_data = [[
            Paragraph('SN', th), Paragraph('Type', th), Paragraph('Borrower', th),
            Paragraph('Ref', th), Paragraph('Staff', th),
            Paragraph('Outflow', th), Paragraph('Inflow', th), Paragraph('Net Balance', th)
        ]]

        d_outflow = Decimal('0.00')
        d_inflow  = Decimal('0.00')
        row_idx   = 1

        for loan in day_loans:
            outflow_amt = loan.amount_given
            d_outflow += outflow_amt
            staff_n = getattr(loan.created_by, 'full_name', '') or (loan.created_by.email if loan.created_by else '-')
            table_data.append([
                Paragraph(str(row_idx), tc),
                Paragraph('Disbursement', tc),
                Paragraph(loan.borrower.full_name, tl),
                Paragraph(f"LN-{loan.id:03d}", tc),
                Paragraph(staff_n, tl),
                Paragraph(format_price(outflow_amt), tr),
                Paragraph('-', tr),
                Paragraph(format_price(outflow_amt), tr),
            ])
            row_idx += 1

        for repay in day_repays:
            inflow_amt = repay.amount_paid
            d_inflow += inflow_amt
            staff_n = getattr(repay.received_by, 'full_name', '') or (repay.received_by.email if repay.received_by else '-')
            table_data.append([
                Paragraph(str(row_idx), tc),
                Paragraph('Repayment', tc),
                Paragraph(repay.loan_transaction.borrower.full_name, tl),
                Paragraph(f"RN-{repay.id:03d}", tc),
                Paragraph(staff_n, tl),
                Paragraph('-', tr),
                Paragraph(format_price(inflow_amt), tr),
                Paragraph(f"-{format_price(inflow_amt)}", tr),
            ])
            row_idx += 1

        g_outflow += d_outflow
        g_inflow  += d_inflow
        net_day = d_outflow - d_inflow

        table_data.append([
            Paragraph('TOTAL FOR DAY', ts_left), Paragraph('', ts_left),
            Paragraph('', ts_left), Paragraph('', ts_left), Paragraph('', ts_left),
            Paragraph(format_price(d_outflow), tr_bold),
            Paragraph(format_price(d_inflow),  tr_bold),
            Paragraph(format_price(net_day),   tr_bold),
        ])

        tbl = RLTable(table_data, colWidths=col_widths, repeatRows=1)
        tbl.setStyle(RLTableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), BRAND_PRIMARY),
            ('VALIGN',     (0, 0), (-1, -1), 'MIDDLE'),
            ('GRID',       (0, 0), (-1, -1), 0.5, BORDER_COLOR),
            ('BACKGROUND', (0, -1), (-1, -1), LIGHT_BG),
            ('SPAN',       (0, -1), (4, -1)),
            ('TOPPADDING',    (0, -1), (-1, -1), 5),
            ('BOTTOMPADDING', (0, -1), (-1, -1), 5),
        ]))
        elements.append(tbl)
        elements.append(Spacer(1, 4 * mm))

    # Grand Summary
    elements.append(Spacer(1, 8 * mm))
    elements.append(Paragraph(
        "GRAND SUMMARY (ALL DATES)",
        ParagraphStyle('GrandTitle', fontName='Helvetica-Bold', fontSize=12, alignment=1, spaceAfter=4*mm, textColor=BRAND_PRIMARY)
    ))

    net_grand = g_outflow - g_inflow
    gs_data = [
        [Paragraph("DESCRIPTION", th), Paragraph("TOTAL VALUE", th)],
        [Paragraph("TOTAL DISBURSED (OUTFLOW)",  ts_left), Paragraph(format_price(g_outflow),  tr_bold)],
        [Paragraph("TOTAL REPAYMENTS (INFLOW)",  ts_left), Paragraph(format_price(g_inflow),   tr_bold)],
        [Paragraph("NET CHANGE (PENDING)",        ts_left), Paragraph(format_price(net_grand),  tr_bold)],
    ]
    gs_tbl = RLTable(gs_data, colWidths=[available_w * 0.6, available_w * 0.4])
    gs_tbl.setStyle(RLTableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), BRAND_PRIMARY),
        ('GRID',       (0, 0), (-1, -1), 0.5, BORDER_COLOR),
        ('VALIGN',     (0, 0), (-1, -1), 'MIDDLE'),
        ('TOPPADDING',    (0, 0), (-1, -1), 8),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
        ('BACKGROUND', (0, 1), (-1, -1), LIGHT_BG),
    ]))
    elements.append(gs_tbl)

    doc.build(elements, canvasmaker=NumberedCanvas)
    buffer.seek(0)
    return FileResponse(buffer, as_attachment=False, filename="Daily_Loans_Report.pdf")
