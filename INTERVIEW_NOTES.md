# SuperNOVA Shop — Interview Notes

## 1. One-line pitch
A full-stack e-commerce app built as **8 Node.js microservices**, a **React** frontend, **RabbitMQ** for events, and an **AI shopping assistant** — containerised with **Docker** and running on **AWS EC2** behind **Nginx**.

## 2. Tech stack (and why)

| Layer | Tech | Why I chose it |
|---|---|---|
| Frontend | React 18, Vite, Redux Toolkit, React Router | Component UI, fast builds, one global store for cart/user/products |
| Animations | GSAP + ScrollTrigger, Three.js, Lenis | Smooth scroll, 3D hero/star-field; heavy libs are lazy-loaded in separate chunks |
| Backend | Node.js + Express | Same language (JS) front and back, lightweight per service |
| Database | MongoDB + Mongoose | Flexible schema for products/orders; each service owns its own data |
| Messaging | RabbitMQ (amqplib) | Services talk through events instead of calling each other directly |
| Auth | JWT in httpOnly cookie, bcrypt | Stateless auth every service can verify with a shared secret |
| Payments | Razorpay | Indian payment gateway, test mode available |
| Images | ImageKit + Multer | Upload product images to a CDN, not the server disk |
| AI | LangGraph + Gemini 2.5 Flash, Socket.io | Chat agent that can search products and add to cart |
| Email | Nodemailer | Notification service sends emails on events |
| Infra | Docker, AWS EC2, Nginx, Let's Encrypt, Cloudflare DNS | Each service is a container; Nginx is the single entry point with HTTPS |
| Testing | Jest, Supertest, mongodb-memory-server | API tests against an in-memory DB |

## 3. Architecture

```
Browser ──HTTPS──> Nginx (api.shivamg.me, EC2)
                    ├── /            -> React build (static files)
                    ├── /api/auth    -> Auth      :3000
                    ├── /api/products-> Product   :3001
                    ├── /api/cart    -> Cart      :3002
                    ├── /api/orders  -> Order     :3003
                    ├── /api/payments-> Payment   :3004
                    ├── /socket.io   -> AI Buddy  :3005 (websocket)
                    └── /api/seller  -> Seller Dashboard :3007
                              │
                     RabbitMQ (event bus) ──> Notification :3006 (emails)
                              │
                       MongoDB (separate DB per service)
```

- **Nginx = API gateway.** Routes by URL path, terminates SSL, serves the frontend. Frontend and API share one domain, so cookies and CORS are simple.
- **Database per service.** No service reads another's DB. It asks over HTTP (sync) or listens for events (async).
- **Sync vs async:**
  - *Sync (HTTP/axios):* Order calls Cart and Product to build an order (needs the answer right now).
  - *Async (RabbitMQ):* everything that "reacts" — emails, stock updates, dashboard stats.

## 4. Key flows (be ready to explain these)

**Login**
1. Auth checks the password with bcrypt and signs a JWT.
2. The JWT goes into an `httpOnly`, `secure` cookie, so JavaScript can't read it (protects against XSS).
3. Every other service has its own small auth middleware that verifies the JWT. There's no central session store.

**Checkout / payment**
1. Order service reads the cart, checks product prices/stock, and creates an order (`PENDING`).
2. Payment service creates a Razorpay order. The amount is in **paise** (rupees × 100).
3. The user pays in the Razorpay popup. Backend **verifies the signature** (HMAC of order id + payment id) so a fake "paid" can't be sent.
4. Payment publishes `PAYMENT_ORDER.PAYMENT_COMPLETED`. Order marks itself `CONFIRMED` and publishes `ORDER_PRODUCT.ORDER_CONFIRMED`. Product reduces stock.
5. Notification emails the user. Seller Dashboard updates revenue. The cart gets cleared.

**AI Buddy**
- Socket.io connection, authenticated with the JWT cookie during the handshake.
- A LangGraph agent loop: LLM ↔ tools. The tools are `searchProduct` and `addProductToCart`. They call the real APIs using the user's token.

**Event naming:** `PRODUCER_CONSUMER.EVENT`, e.g. `PAYMENT_NOTIFICATION.PAYMENT_COMPLETED`. Each queue has one clear consumer.

## 5. Razorpay — deep dive

### What it is
Razorpay is an Indian payment gateway. It takes the card/UPI/netbanking details on **its own** secure popup, so my servers never touch card data (less PCI compliance burden for me).

### Two keys
| Key | Where it lives | Used for |
|---|---|---|
| `key_id` (public) | sent to the browser | opening the checkout popup |
| `key_secret` (private) | only in the Payment service `.env` | creating orders + verifying signatures |

### How it is integrated (step by step)
1. **User clicks "Pay".** The frontend loads `checkout.js` from Razorpay's CDN (only on the payment page, not on every page).
2. **Create payment** → `POST /api/payments/create/:orderId`.
   - Payment service asks the Order service for the order total. **The price comes from my DB, never from the browser.**
   - Calls `razorpay.orders.create({ amount: rupees × 100, currency })`. Razorpay works in **paise**.
   - Saves a `Payment` document with status `PENDING` and the `razorpayOrderId`.
   - Returns the payment info + public `key_id`.
3. **Popup opens.** `new window.Razorpay({ key, order_id, amount, handler, modal.ondismiss }).open()`. The user pays inside Razorpay's popup.
4. **Razorpay returns 3 values** to my `handler`: `razorpay_order_id`, `razorpay_payment_id`, `razorpay_signature`.
5. **Verify** → `POST /api/payments/verify`.
   - Server recomputes `HMAC_SHA256(order_id + "|" + payment_id, key_secret)` and compares it with the signature (`validatePaymentVerification`).
   - Only the server knows the secret, so a user **can't fake** a successful payment from the browser.
   - If it matches, the payment becomes `COMPLETED`.
6. **Events after success** (RabbitMQ):
   - `PAYMENT_ORDER.PAYMENT_COMPLETED` → Order goes `PENDING → CONFIRMED` → `ORDER_PRODUCT.ORDER_CONFIRMED` → Product reduces stock.
   - `PAYMENT_NOTIFICATION.PAYMENT_COMPLETED` → Notification sends a confirmation email.
   - `PAYMENT_SELLER_DASHBOARD.PAYMENT_UPDATED` → seller revenue updates.
   - The paid items are removed from the cart (best effort).

```
Browser ──create──> Payment svc ──get total──> Order svc
   │                    └──orders.create──> Razorpay
   │<── order_id + key_id
   ├── popup: user pays ──> Razorpay
   │<── order_id, payment_id, signature
   └──verify──> Payment svc (HMAC check) ──events──> Order / Product / Notification / Seller
```

### What if it fails?
| Situation | What happens now |
|---|---|
| `checkout.js` can't load (network/ad-blocker) | Alert "Failed to load Razorpay SDK". No order is created at Razorpay. |
| Creating the Razorpay order fails | API returns 500, the UI shows an error. Our order stays `PENDING`, so the user can retry. |
| User closes the popup | `ondismiss` shows "Payment cancelled". Payment stays `PENDING`, no money taken. |
| Card declined / UPI fails | Razorpay shows the error inside the popup and lets the user retry. My `handler` is never called, so nothing changes on my side. |
| Signature doesn't match (tampering) | `400 Invalid signature`. The order is **not** confirmed. |
| Same payment verified twice | The second call finds no `PENDING` payment, so it returns 404. Confirming the order is also guarded (`status: "PENDING"` filter), so stock isn't reduced twice. |
| Server error during verify | Returns 500 and publishes `PAYMENT_NOTIFICATION.PAYMENT_FAILED`, so the user gets an email. |
| Money deducted but browser closed before verify | **Known gap.** The payment stays `PENDING` in my DB. |

### Honest improvements (good to mention)
- **Webhooks** (`payment.captured`, `payment.failed`). Razorpay calls my server directly, so the "browser closed before verify" case is fixed. Verify with the webhook secret.
- Handle the popup's `payment.failed` event and actually set the status to `FAILED` (the enum exists but isn't used yet).
- **Refunds** through the Razorpay API when an order is cancelled after payment.
- A cron job that **reconciles** old `PENDING` payments by fetching their status from Razorpay.
- Use an internal service URL instead of the public domain for Payment → Order calls.

### Quick Q&A
- **Why create an order on the server first?** It locks the amount server-side and gives an `order_id`. The signature is tied to that id, so it can't be reused for another order.
- **Why multiply by 100?** Razorpay wants the smallest unit (paise). ₹199 = 19900.
- **Is sending `key_id` to the browser safe?** Yes. It's public, like a username. The `key_secret` never leaves the server.
- **Test mode?** Use `rzp_test_` keys and Razorpay's test cards/UPI IDs. No real money moves.

## 6. Deployment
- Each service has a **Dockerfile** and runs with `docker run --restart always --env-file .env`.
- **Nginx** reverse-proxies `/api/*` to `127.0.0.1:<port>`. It also handles WebSocket upgrade headers for Socket.io.
- **SSL:** Let's Encrypt via certbot. **DNS:** Cloudflare A-record → EC2 IP.
- **Frontend:** `deploy/deploy.sh` builds with Vite, uploads `dist/` over SSH, and reloads Nginx. It **rolls back automatically** if `nginx -t` fails. Hashed assets are cached for a year, `index.html` is never cached.
- A copy of the frontend is also on Render.

## 7. Likely interview questions — short answers

**Why microservices and not a monolith?**
Each part scales and deploys on its own. A crash in Notification doesn't stop checkout, and each service stays small. *Trade-off:* more moving parts, harder debugging, and data consistency across services gets harder. For a small team a monolith would be simpler. I built it this way to learn distributed patterns.

**Why RabbitMQ and not direct HTTP calls everywhere?**
It decouples services. Payment doesn't need to know who cares that a payment happened. If a consumer is down, messages wait in the queue instead of getting lost.

**Why not Kafka?**
Kafka is for high-throughput event streams and replay. RabbitMQ is simpler for task-style queues at this scale.

**How do you keep data consistent across services?**
Eventual consistency through events (a basic *choreography saga*). Order goes PENDING → CONFIRMED only after the payment event arrives. *Improvement:* an outbox pattern and idempotent consumers, so a duplicate message can't reduce stock twice.

**How is auth shared across services?**
One JWT secret. Each service verifies the token itself (stateless). Role checks (`user` / `seller`) live in middleware.

**Why httpOnly cookie instead of localStorage?**
JavaScript can't read it, so an XSS attack can't steal the token. `sameSite` + CORS whitelist reduce CSRF risk.

**How do you stop payment tampering?**
The amount comes from the server-side order, not the client. The Razorpay signature is verified with the secret key before the order is marked paid.

**Why a database per service?**
Loose coupling: one service's schema change can't break another. *Cost:* no cross-service joins, so data is fetched via API or copied via events (e.g. Seller Dashboard keeps its own copy of orders and products).

**What does Nginx do here?**
Single entry point / API gateway: path routing, SSL termination, gzip, static file hosting, WebSocket proxying.

**How would you scale this?**
Run more containers per service behind a load balancer. Move to Docker Compose → Kubernetes/ECS. Use managed MongoDB Atlas and a managed RabbitMQ (Amazon MQ). Add Redis caching for the product list. Use a CDN for the frontend.

**What would you improve?**
- CI/CD (GitHub Actions) instead of manual deploys
- docker-compose for the whole stack
- Centralised logging/monitoring (e.g. ELK, Grafana)
- Health checks
- Rate limiting
- Retries/dead-letter queues in RabbitMQ
- Services calling each other on internal URLs instead of the public domain
- Token blacklist on logout (a Redis client exists but isn't used yet)

**Hardest bug you fixed?**
(Pick a real one.)
- Express route order: `/search` was declared after `/:id`, so "search" was treated as a product id.
- Razorpay amount had to be in paise.
- Cross-site cookies only worked once the frontend and API were served from one domain through Nginx.

**Frontend performance?**
- Vite code-splitting: Three.js and GSAP load in separate lazy chunks.
- Long-lived caching for hashed assets.
- Redux keeps API data so pages don't refetch it.

## 8. Numbers to remember
- 8 backend services, ports 3000–3007
- ~14 RabbitMQ event types
- 1 domain (`api.shivamg.me`) for both the app and the API
- Gemini 2.5 Flash for the AI agent, with 2 tools
