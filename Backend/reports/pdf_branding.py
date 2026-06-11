from reportlab.platypus import Table as RLTable, TableStyle as RLTableStyle, Spacer, Paragraph, Image as RLImage
from reportlab.lib import colors as rl_colors
from reportlab.lib.units import inch, mm
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.colors import HexColor
from reportlab.pdfgen import canvas
from django.conf import settings
import os

# ── Unified Design Palette (Phase 10) ───────────────────────────────────────
BRAND_PRIMARY = HexColor('#042D53')   # Slate blue / Deep navy
BRAND_ACCENT  = HexColor('#1E3A8A')   # Vibrant blue
TEXT_DARK     = HexColor('#0F172A')   # Slate-900
TEXT_MUTED    = HexColor('#475569')   # Slate-600
BORDER_COLOR  = HexColor('#E2E8F0')   # Slate-200
LIGHT_BG      = HexColor('#F8FAFC')   # Slate-50
SUCCESS_GREEN = HexColor('#10B981')   # Emerald-500
FAILED_RED    = HexColor('#EF4444')   # Rose-500
WHITE         = rl_colors.white

# Compatibility aliases
BRAND_COLOR = BRAND_PRIMARY

# ── Safe Formatting Helper (Phase 7 / Remove ₦) ───────────────────────────
def format_price(value):
    """Formats numeric values cleanly as decimals, removing the ₦ symbol to avoid unicode box fallbacks."""
    if value is None:
        return "0.00"
    try:
        val = float(value)
        return f"{val:,.2f}"
    except (ValueError, TypeError):
        # Fallback and clean any existing symbols
        val_str = str(value).replace('₦', '').replace('N', '').strip()
        try:
            return f"{float(val_str.replace(',', '')):,.2f}"
        except Exception:
            return val_str

# ── PIL Aspect-Ratio Image Scaler (Phase 9) ─────────────────────────────────
def get_image_flowable(img_path, max_width, max_height):
    """
    Safely return a scaled RLImage flowable within max_width/max_height,
    preserving original aspect ratio. Returns None if invalid or missing.
    """
    if not img_path or not os.path.exists(img_path):
        return None
    try:
        from PIL import Image as PILImage
        with PILImage.open(img_path) as img:
            w, h = img.size
        
        aspect = h / w
        if w > h:
            width = min(max_width, w)
            height = width * aspect
            if height > max_height:
                height = max_height
                width = height / aspect
        else:
            height = min(max_height, h)
            width = height / aspect
            if width > max_width:
                width = max_width
                height = width * aspect
        
        return RLImage(img_path, width=width, height=height)
    except Exception:
        return None

# ── Dynamic Vendor Branding Resolver (Phase 8) ─────────────────────────────
def get_vendor_branding(vendor):
    """
    Resolves branding details for a vendor shop, prioritizing updated fields
    and falling back to legacy attributes if the newer ones are empty.
    Returns: (store_name, store_address, store_phone, store_email, logo_path, website, tagline)
    """
    store_name = 'Sharp Shop'
    store_address = ''
    store_phone = ''
    store_email = ''
    logo_path = None
    store_website = ''
    store_tagline = ''

    if not vendor:
        return store_name, store_address, store_phone, store_email, logo_path, store_website, store_tagline

    store_name = vendor.business_name or 'Sharp Shop'
    store_address = vendor.address or ''
    store_phone = vendor.phone or ''
    if hasattr(vendor, 'email') and callable(vendor.email):
        store_email = vendor.email()
    elif hasattr(vendor, 'user') and vendor.user:
        store_email = vendor.user.email

    try:
        if hasattr(vendor, 'shop') and vendor.shop:
            shop = vendor.shop
            store_name = getattr(shop, 'store_name', None) or getattr(shop, 'shop_name', None) or store_name
            store_phone = getattr(shop, 'store_phone', None) or getattr(shop, 'phone', None) or store_phone
            store_email = getattr(shop, 'store_email', None) or getattr(shop, 'email', None) or store_email
            store_address = getattr(shop, 'store_address', None) or getattr(shop, 'address', None) or store_address
            store_website = getattr(shop, 'store_website', store_website)
            store_tagline = getattr(shop, 'store_tagline', store_tagline)
            
            logo_field = getattr(shop, 'store_logo', None) or getattr(shop, 'logo', None)
            if logo_field and hasattr(logo_field, 'path'):
                logo_path = logo_field.path
    except Exception:
        pass

    return store_name, store_address, store_phone, store_email, logo_path, store_website, store_tagline

# Legacy support
def _get_vendor_branding(vendor):
    return get_vendor_branding(vendor)[:4]

# ── Dynamic A4 Document Header (Phase 3 & Phase 6) ──────────────────────────
def build_pdf_header(elements, store_name, store_address, store_phone, store_email, logo_path, available_width):
    """Appends Store Logo (Top Left), Store Info, and Software Logo (Top Right) to the story."""
    soft_logo_path = getattr(settings, 'SOFTWARE_LOGO', None)

    # Load and scale Store Logo
    store_logo_flowable = get_image_flowable(logo_path, max_width=1.2 * inch, max_height=0.8 * inch)
    # Load and scale Software Logo
    soft_logo_flowable = get_image_flowable(soft_logo_path, max_width=1.2 * inch, max_height=0.8 * inch)

    store_title_style = ParagraphStyle(
        'StoreTitle', fontName='Helvetica-Bold', fontSize=14, leading=16, textColor=BRAND_PRIMARY
    )
    store_info_style = ParagraphStyle(
        'StoreInfo', fontName='Helvetica', fontSize=8.5, leading=11, textColor=TEXT_MUTED
    )

    store_details_flowables = [
        Paragraph(store_name.upper(), store_title_style),
        Paragraph(store_address or 'No Address Provided', store_info_style),
        Paragraph(f"Tel: {store_phone or 'N/A'}  |  Email: {store_email or 'N/A'}", store_info_style)
    ]

    # Assemble Left Side (Logo + Info)
    if store_logo_flowable:
        left_table = RLTable(
            [[store_logo_flowable, store_details_flowables]],
            colWidths=[1.4 * inch, available_width - 2.8 * inch]
        )
        left_table.setStyle(RLTableStyle([
            ('VALIGN', (0, 0), (-1, -1), 'TOP'),
            ('LEFTPADDING', (0, 0), (-1, -1), 0),
            ('RIGHTPADDING', (0, 0), (-1, -1), 0),
            ('TOPPADDING', (0, 0), (-1, -1), 0),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 0),
        ]))
        left_block = left_table
    else:
        left_block = store_details_flowables

    # Combine Left Block & Right Software Logo
    header_table = RLTable(
        [[left_block, soft_logo_flowable or '']],
        colWidths=[available_width - 1.4 * inch, 1.4 * inch]
    )
    header_table.setStyle(RLTableStyle([
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('ALIGN', (1, 0), (1, 0), 'RIGHT'),
        ('LEFTPADDING', (0, 0), (-1, -1), 0),
        ('RIGHTPADDING', (0, 0), (-1, -1), 0),
        ('TOPPADDING', (0, 0), (-1, -1), 0),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 0),
    ]))

    elements.append(header_table)
    elements.append(Spacer(1, 3 * mm))

    # Divider bar
    divider = RLTable([['']], colWidths=[available_width])
    divider.setStyle(RLTableStyle([
        ('LINEBELOW', (0, 0), (-1, -1), 1, BORDER_COLOR),
        ('TOPPADDING', (0, 0), (-1, -1), 0),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 0),
    ]))
    elements.append(divider)
    elements.append(Spacer(1, 6 * mm))

# Legacy wrapper support
def _build_pdf_header(elements, store_name, store_address, store_phone, logo_path, available_width):
    build_pdf_header(elements, store_name, store_address, store_phone, '', logo_path, available_width)

# ── Dynamic Two-Pass Page Decorator Canvas (Phase 6) ──────────────────────────
class NumberedCanvas(canvas.Canvas):
    """A two-pass canvas that dynamically counts total pages and draws a clean footer."""
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations(num_pages)
            super().showPage()
        super().save()

    def draw_page_decorations(self, page_count):
        self.saveState()

        # Margins & Dimensions
        page_w, page_h = self._pagesize
        margin = 12 * mm

        # Fetch Branding settings
        soft_name = getattr(settings, 'SOFTWARE_NAME', 'Sharp Shop')
        soft_email = getattr(settings, 'SOFTWARE_SUPPORT_EMAIL', 'support@sharpshop.com')
        soft_web = getattr(settings, 'SOFTWARE_WEBSITE', 'https://sharpshop.com')

        # Retrieve dynamic store name passed to SimpleDocTemplate
        store_branding_str = ""
        if hasattr(self, '_doctemplate') and self._doctemplate:
            doc = self._doctemplate
            store_name = getattr(doc, 'store_name', '')
            store_phone = getattr(doc, 'store_phone', '')
            if store_name:
                store_branding_str = f"{store_name}"
                if store_phone:
                    store_branding_str += f" ({store_phone})"

        # Draw line separator
        self.setStrokeColor(BORDER_COLOR)
        self.setLineWidth(0.5)
        self.line(margin, 45, page_w - margin, 45)

        # Footer Left: Store Name / Software Powered-by text
        self.setFillColor(TEXT_MUTED)
        self.setFont('Helvetica', 7.5)
        if store_branding_str:
            left_text = f"{store_branding_str.upper()}  |  Powered by {soft_name}"
        else:
            left_text = f"Powered by {soft_name}  |  {soft_web}"
        self.drawString(margin, 30, left_text)

        # Footer Center: Software Support Email
        self.drawCentredString(page_w / 2.0, 30, f"Support: {soft_email}")

        # Footer Right: Page Numbering
        page_num_str = f"Page {self._pageNumber} of {page_count}"
        self.drawRightString(page_w - margin, 30, page_num_str)

        self.restoreState()

# Legacy footer callback
def on_page_footer(canvas_inst, doc_inst, store_name, store_address, store_phone, L_MARGIN, R_MARGIN, page_w, footer_h=30, footer_y=0):
    pass  # Superseded by NumberedCanvas for clean PDF architecture
