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

## Project Tracking

### Recent Achievements (Phase: Architecture & Type Safety)
- [x] **Architecture Refinement**: Resolved React Fast Refresh warnings by splitting `AuthContext` definitions from implementation.
- [x] **Global Type Safety**: Replaced all `any` types with strictly defined interfaces. Verified codebase with `tsc` (0 errors).
- [x] **Admin Reporting Fixes**: Corrected numeric summation logic for payment reports and standardized product image/ID handling.
- [x] **UX Enhancements**: Improved error messaging consistency using `sonner` and `unknown` type assertions in catch blocks.

### Roadmap (Next Steps)
- [ ] **Automated Testing**: Implement unit and integration tests for core business logic (Cart, Subscriptions, Payments).
- [ ] **Payment Gateway Integration**: Finalize Monnify/Paystack production configurations.
- [ ] **Vendor Performance Metrics**: Add charts for sales trends and product performance in the vendor dashboard.
- [ ] **Inventory Advanced Tracking**: Implement low-stock alerts and automated inventory adjustments.
- [ ] **Deployment Strategy**: Configure CI/CD pipelines and production environment security (SSL, CORS, ENV hardening).

---
*Last updated: April 28, 2026*
