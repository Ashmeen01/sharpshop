from reportlab.platypus import Table as RLTable, TableStyle as RLTableStyle, Spacer, Paragraph, Image as RLImage
from reportlab.lib import colors as rl_colors
from reportlab.lib.units import inch, mm
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.colors import HexColor
import os

BRAND_COLOR = HexColor('#042D53')

def get_vendor_branding(vendor):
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

def build_pdf_header(elements, store_name, store_address, store_phone, logo_path, available_width):
    """Append logo + business info + divider to elements list."""
    center_style = ParagraphStyle(
        'HeaderCenter', fontName='Helvetica', fontSize=10, leading=15, alignment=1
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
        ('LINEBELOW', (0, 0), (-1, -1), 2, BRAND_COLOR),
        ('TOPPADDING', (0, 0), (-1, -1), 2),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 0),
    ]))
    elements.append(divider)
    elements.append(Spacer(1, 6 * mm))

def on_page_footer(canvas, doc, store_name, store_address, store_phone, L_MARGIN, R_MARGIN, page_w, footer_h=30, footer_y=0):
    canvas.saveState()
    canvas.setFillColor(BRAND_COLOR)
    canvas.rect(0, footer_y, page_w, footer_h, stroke=0, fill=1)

    canvas.setFillColor(rl_colors.white)
    canvas.setFont('Helvetica-Bold', 7)
    footer_text = f"{store_name.upper()}  |  {store_address}  |  {store_phone}"
    canvas.drawString(L_MARGIN, footer_y + 16, footer_text)
    
    canvas.setFont('Helvetica', 7)
    canvas.drawString(L_MARGIN, footer_y + 7,
                      "Developed by SharpShop AI (09018184010)")

    canvas.setFont('Helvetica-Bold', 7.5)
    canvas.drawRightString(page_w - R_MARGIN, footer_y + 12,
                           f"Page {doc.page}")
    canvas.restoreState()
