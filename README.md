# Books Ville — Node Backend

NestJS + TypeScript + Prisma port of the original Spring Boot service in `../books-ville-BE/BooksVille`.
Serves the **same URL contract** (`http://localhost:8080/api/v1`) so the React frontend needs no changes.

## Setup

```powershell
npm install
npm run prisma:generate
npm run prisma:push       # syncs schema to booksville_node DB
npm run start:dev
```

Swagger: http://localhost:8080/api/v1/docs
Health:  http://localhost:8080/api/v1/health

## Module layout (one folder per domain)

| Folder | Replaces (Java) |
|---|---|
| `modules/auth` | `AuthController`, `AuthServiceImpl`, `SecurityConfig`, JWT filter, Google OAuth |
| `modules/users` | `UserController`, `UserServiceImpl` |
| `modules/books` | `BookController`, `BookServiceImpl`, `FilterController` |
| `modules/cart` | `CartController`, `CartServiceImpl` |
| `modules/orders` | (new, split out of Transaction) |
| `modules/transactions` | `TransactionController`, `TransactionServiceImpl` |
| `modules/subscriptions` | `SubscriptionController`, `SubscriptionServiceImpl` |
| `modules/reviews` | `RatingsAndReviewController`, `RatingsAndReviewServiceImpl` |
| `modules/saved-books` | (user-saved books CRUD) |
| `modules/suggestions` | `SuggestionController`, `SuggestionServiceImpl` |
| `modules/notifications` | `NotificationController`, `NotificationCache` |
| `modules/admin` | `AdminController`, `AdminServiceImpl` |
| `modules/uploads` | `FileUploadImpl` (Cloudinary) |
| `modules/mail` | `EmailSenderServiceImpl` (Nodemailer) |
| `modules/payments` | Paystack/Flutterwave webhooks + verification |

Only `health` is wired at scaffold time — the rest are empty folders filled in as endpoints are ported.

## DB

Uses a separate database `booksville_node` so it coexists with the Java backend's `booksville` DB during the migration. Switch to the shared one once the port is complete.
