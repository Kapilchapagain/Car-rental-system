# ZoomCar – Car Rental System

ZoomCar is a MERN-stack car rental web application. Customers can browse vehicles, check availability for selected rental dates, place bookings, and view their orders. Administrators can manage vehicles, bookings, users, blog posts, and payment records through a separate admin area.

> **Project status:** The frontend production build, MongoDB connection, backend health endpoint, password-recovery flow, role-based route protection, and responsive layouts have been tested. Payment gateway sandbox availability should be checked before a live demonstration. This project should not be treated as production-ready without a further security review.

## Features

### Customer

- Register, log in, and log out.
- Forgot-password and password-reset flow using email.
- Browse vehicles and view individual vehicle details.
- Search and filter available vehicles.
- Select rental dates and check vehicle availability.
- Add vehicles to the cart and proceed to checkout.
- Place rental bookings and view personal orders.
- View and update profile details and change the account password.

### Administrator

- Separate administrator access with role-based route protection.
- Dashboard showing vehicle, booking, user, blog, and payment information.
- Create, update, and delete vehicle listings.
- View and manage customer bookings and booking statuses.
- Manage users while protecting the administrator account.
- Mark eligible cash-on-delivery (COD) orders as paid after receiving payment.
- Create, update, and delete blog posts.
- View and update administrator profile details.

### Booking and payment

- Rental-date availability checks to prevent overlapping active bookings.
- Booking and payment statuses are tracked separately.
- COD, eSewa, and Khalti payment flows are included in the application.
- Online payment verification is handled by backend endpoints.

**Payment note:** Gateway sandbox access depends on network connectivity and the relevant sandbox credentials. Test the gateway you plan to demonstrate before the presentation. Do not put live payment credentials in this README or commit them to Git.

## Technology Stack

| Area | Technologies |
|---|---|
| Frontend | React, Vite, Tailwind CSS, React Router, Axios |
| Backend | Node.js, Express.js (CommonJS) |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JSON Web Tokens (JWT), password hashing, protected routes |
| Email | Nodemailer with SMTP |
| Icons and charts | Lucide React, Recharts |
| Payment integrations | COD, eSewa, Khalti |

## Project Structure

The project is divided into separate frontend and backend applications:

```text
zoomcar/
├── backend/
│   ├── controllers/       # Request handlers and business logic
│   ├── models/            # Mongoose database models
│   ├── routes/            # Express API routes
│   ├── middleware/        # Authentication and authorization middleware
│   ├── server.js          # Express application entry point
│   ├── package.json
│   └── .env               # Local environment variables (not committed)
│
├── frontend/
│   ├── src/
│   │   ├── components/    # Reusable UI components
│   │   ├── context/       # React context providers
│   │   ├── pages/         # Customer and administrator pages
│   │   ├── utils/         # API utilities
│   │   └── ...
│   ├── package.json
│   └── .env               # Optional frontend environment settings
│
└── README.md
```

This is a simplified overview; individual files and folders may vary as the project evolves.

## Requirements

Install the following before running the project:

- Node.js and npm.
- A MongoDB Atlas cluster or another compatible MongoDB deployment.
- Git (optional, for cloning and version control).

## Installation and Setup

### 1. Clone the repository

```bash
git clone <YOUR_REPOSITORY_URL>
cd zoomcar
```

Replace `<YOUR_REPOSITORY_URL>` with the URL of your ZoomCar repository.

### 2. Install backend dependencies

```bash
cd backend
npm install
```

Create a `backend/.env` file. Add the values required by your backend configuration. At minimum, the application uses settings for the MongoDB connection, JWT signing, frontend origin, and email delivery. A typical configuration may look like this:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
CLIENT_URL=http://localhost:3000

SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your_email_address
SMTP_PASS=your_email_app_password
MAIL_FROM="ZoomCar Support <your_email_address>"
```

Use the exact variable names expected by your local backend code. If your project uses additional eSewa or Khalti configuration variables, add those locally as defined in the payment configuration. Never commit `.env` files, database passwords, JWT secrets, SMTP app passwords, or payment keys.

Start the backend:

```bash
npm run dev
```

The backend is configured to use port `5000` in the local development setup. A health endpoint is available at:

```text
http://localhost:5000/api/health
```

A successful response currently looks like:

```json
{
  "status": "Server is running ✅"
}
```

### 3. Install frontend dependencies

Open another terminal:

```bash
cd frontend
npm install
```

Start the Vite development server:

```bash
npm run dev
```

The local frontend development address is:

```text
http://localhost:3000
```

The Vite development configuration proxies `/api` requests to the backend at `http://localhost:5000`.

## Useful Commands

Run these commands from the relevant application directory.

### Backend

```bash
npm install
npm run dev
```

### Frontend

```bash
npm install
npm run dev
npm run build
```

The frontend production build is generated in `frontend/dist/`.

## Main API Routes

The backend groups its API under `/api`.

| Area | Endpoint | Purpose |
|---|---|---|
| Authentication | `/api/auth/register` | Register a customer |
| Authentication | `/api/auth/login` | Log in |
| Authentication | `/api/auth/me` | Get the current authenticated user |
| Authentication | `/api/auth/forgot-password` | Request a password-reset email |
| Authentication | `/api/auth/reset-password/:token` | Reset a password using a valid token |
| Authentication | `/api/auth/profile` | Update the authenticated user's profile |
| Authentication | `/api/auth/change-password` | Change the authenticated user's password |
| Cars | `/api/cars` | Retrieve vehicle listings |
| Orders | `/api/orders` | Create a booking or retrieve administrator booking records, depending on method and access |
| Orders | `/api/orders/myorders` | Retrieve the authenticated customer's orders |
| Orders | `/api/orders/verify-esewa` | Verify an eSewa payment |
| Orders | `/api/orders/verify-khalti` | Verify a Khalti payment |
| Orders | `/api/orders/dashboard-stats` | Retrieve administrator dashboard statistics |
| Users | `/api/users` | Administrator user management |
| Blogs | `/api/blogs` | Retrieve and manage blog posts, subject to route permissions |

Protected endpoints require authentication. Administrator endpoints additionally require administrator authorization. Check the corresponding backend route files for the complete methods, request bodies, and access rules.

## Security and Configuration Notes

- Keep `.env` files out of version control.
- Use strong, unique values for JWT and database credentials.
- Restrict the MongoDB Atlas IP access list to trusted addresses; avoid leaving unrestricted access enabled.
- Use HTTPS and appropriate security controls before public deployment.
- Configure email SMTP and payment gateway credentials privately.
- The backend dependency audit previously reported critical advisories in the MongoDB Node.js driver dependency tree. Dependencies have intentionally not been force-upgraded during final testing to avoid introducing unverified breaking changes. Review and resolve these advisories before deploying the application publicly.

## Testing Checklist

The following items have been reported as tested during development:

- [x] Frontend production build completes successfully.
- [x] MongoDB Atlas connection succeeds.
- [x] Backend health endpoint responds successfully.
- [x] Forgot-password email and password-reset flow work.
- [x] Customer and administrator protected routes enforce role access.
- [x] Responsive layouts have been checked at mobile, tablet, and desktop widths.
- [x] Administrator vehicle, booking, user, and blog management features work.
- [x] COD orders can be marked as paid by an administrator when eligible.

Profile editing and the final end-to-end regression test should be completed before the final presentation. Re-test eSewa and Khalti sandbox connectivity on the presentation network.

## Screenshots

Add application screenshots here before publishing the repository. Suggested screenshots:

- Home page
- Vehicle listing and vehicle details
- Cart and checkout
- Customer orders and profile
- Administrator dashboard
- Vehicle, booking, user, and blog management screens

## License

Add the license and ownership information required by your institution or project team before publishing this repository.
