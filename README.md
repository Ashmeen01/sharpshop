# SharpShop

SharpShop is a comprehensive multi-vendor SaaS e-commerce platform. It empowers vendors to create and manage their own online storefronts, subscribe to platform services, and manage their products. The platform includes dedicated, feature-rich dashboards for both vendors and master administrators.

## Tech Stack

### Frontend
- **Framework:** React with Vite
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **Components:** shadcn/ui
- **State Management & Data Fetching:** React Query (TanStack Query)
- **Routing:** React Router DOM
- **Notifications:** Sonner / SweetAlert2

### Backend
- **Framework:** Django (Python)
- **Database:** SQLite (default/development)
- **Key Modules:** 
  - `accounts`: User identity, authentication, and role management.
  - `vendors`: Vendor profiles, onboarding, and shop configuration.
  - `products`: Product catalogs, variants, and inventory tracking.
  - `subscriptions`: SaaS subscription handling, trial periods, and billing cycles.
  - `marketplace`: Public-facing storefronts and customer product discovery.
  - `orders` & `payments`: Cart management, transaction processing, and order fulfillment.

## Getting Started

### Prerequisites
- Node.js & npm
- Python 3.x

### Frontend Setup
1. Navigate to the frontend directory: 
   ```bash
   cd frontend
   ```
2. Install dependencies: 
   ```bash
   npm install
   ```
3. Start the development server: 
   ```bash
   npm run dev
   ```

### Backend Setup
1. Navigate to the backend directory: 
   ```bash
   cd backend
   ```
2. Create a virtual environment: 
   ```bash
   python -m venv venv
   ```
3. Activate the virtual environment:
   - Windows: `venv\Scripts\activate`
   - Unix/macOS: `source venv/bin/activate`
4. Install dependencies: 
   ```bash
   pip install -r requirements.txt
   ```
5. Apply database migrations: 
   ```bash
   python manage.py migrate
   ```
6. Start the development server: 
   ```bash
   python manage.py runserver
   ```

## Recent Features & Enhancements
- **Dashboards:** Advanced and distinct layouts for Master Admin and Vendor user roles.
- **Subscriptions:** Comprehensive SaaS subscription management, accurate trial countdowns, and manual admin interventions.
- **Type Safety:** Strong TypeScript typing across frontend services, minimizing runtime errors.
- **UX Improvements:** Modernized alert popups via SweetAlert2/Sonner, and responsive, styled tables for data-heavy views.
