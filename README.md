# ZKAuth - Zero Knowledge Passwordless Authentication Platform

ZKAuth is a production-grade Software-as-a-Service (SaaS) authentication platform that implements a **Zero-Knowledge passwordless identity validation system**. 

By utilizing the **Schnorr Non-Interactive Zero-Knowledge Proof (NIZKP) Protocol** over Elliptic Curve cryptography (secp256k1) with the **Fiat-Shamir heuristic**, ZKAuth eliminates the need to transmit, hash, or store passwords. 

---

## 🔒 Cryptographic Foundations (Schnorr NIZKP)

Traditional databases store password hashes, making them targets for database leaks and brute force attacks. ZKAuth stores only the user's **public key point (Y)** on the server. The user proves ownership of the matching **private key (x)** via a mathematical challenge-response protocol without transmitting any secrets.

### Protocol Phase Details

#### 1. Parameter Initialization
- **Curve**: secp256k1 (order $n$, base generator point $G$).
- **Client Key Pair**: Private key $x \in [1, n-1]$, Public point $Y = x \times G$.

#### 2. Registration Flow
1. Client generates private key $x$ inside browser WebCrypto sandbox.
2. Client computes public key $Y = x \times G$.
3. Client registers with `{ email, name, publicKey: Y }`. The server stores only this information.

#### 3. Authentication Flow (Schnorr NIZKP with Fiat-Shamir)
1. **Nonce Generation**: Client generates random scalar $v \in [1, n-1]$.
2. **Commitment**: Client computes point $T = v \times G$.
3. **Challenge Generation**: Client computes scalar $c = \text{SHA256}(\text{ID} \parallel Y \parallel T \parallel \text{Timestamp}) \pmod n$.
4. **Response Generation**: Client computes response scalar $r = (v - c \times x) \pmod n$.
5. **Transmit Proof**: Client transmits `{ email, challenge: c, response: r, timestamp }` in a single NIZKP request.

#### 4. Server Verification
1. Server checks if challenge $c$ has been replayed in the last 5 minutes (using Redis cache).
2. Server verifies that the timestamp is within $\pm 5$ minutes of current UTC time.
3. Server reconstructs the commitment point: $T' = r \times G + c \times Y$.
4. Server recomputes the challenge: $c' = \text{SHA256}(\text{ID} \parallel Y \parallel T' \parallel \text{Timestamp}) \pmod n$.
5. Verification succeeds if and only if $c' == c$.

---

## 🎨 Pedagogical Elliptic Curve Visualization

To bridge the gap between abstract mathematical formulas and intuitive engineering comprehension, the frontend includes a custom **Elliptic Curve Cryptography (ECC) Visualizer** ([EccVisualizer.tsx](file:///c:/mzkp/frontend/src/components/EccVisualizer.tsx)).

### Geometric Group Law Demonstration
The visualizer plots the Weierstrass elliptic curve $y^2 = x^3 - 4x + 8$ over the real field $\mathbb{R}$. It animates the geometric construction of **point addition**:
1. **Operand Plotting:** It highlights two points, $P$ (symbolizing the Private Key Base) and $Q$ (symbolizing the Ephemeral Nonce commitment) on the curve.
2. **Secant Intersect:** It draws the straight secant line passing through $P$ and $Q$.
3. **Third Point Intersection:** It shows the intersection of this line with the curve at point $R'$ (third intersection).
4. **Reflection (Negation):** It reflects $R'$ vertically across the X-axis (negating the y-coordinate) to yield the final point $R = P + Q$.

### Pedagogical Value
While actual zero-knowledge proof protocols are calculated over finite fields ($\mathbb{F}_p$) where points appear scattered and non-intuitive, visualizing the same group operations over the continuous field $\mathbb{R}$ allows researchers and students to build an intuitive mental model of:
- **Asymmetric Relations:** Why knowing the result point $R$ and the generator point $P$ makes it computationally hard to reverse-engineer the scalar multiplier (Discrete Logarithm Problem).
- **Group Structure:** Commutativity ($P + Q = Q + P$) and the algebraic consistency of elliptic curve math.

---

## 🛠 Technology Stack

### Frontend
- **Framework**: Next.js 15 (App Router, Standalone build mode)
- **State Management**: Zustand (with local storage persistence)
- **API Queries**: TanStack React Query v5
- **Styling**: Tailwind CSS v4 & custom glassmorphism
- **Visualizations**: HTML5 Canvas (ECC curve drawing) & Recharts

### Backend
- **Framework**: NestJS 11 (Modular, Dependency Injected architecture)
- **ORM**: Prisma 7
- **Database**: PostgreSQL (Prisma models for User, Session, Proof, AuditLog, and SecurityEvent)
- **Cache**: Redis (Session cache & ZKP replay prevention)
- **Monitoring**: Prometheus (prom-client) & Grafana

---

## 📂 Project Structure

```
zeroproof/
├── backend/                  # NestJS Application
│   ├── src/
│   │   ├── common/           # Cryptography & Prometheus Metrics collectors
│   │   ├── modules/          # Auth, User, Session, Audit, Security Engine
│   │   ├── prisma/           # Prisma service
│   │   └── redis/            # Redis service
│   ├── Dockerfile
│   └── tsconfig.json
├── frontend/                 # Next.js 15 Application
│   ├── src/
│   │   ├── app/              # Router Pages (Landing, Auth, Dashboard)
│   │   ├── components/       # Providers, ECC Canvas Visualizer
│   │   └── lib/              # Client API, Zustand store, client crypto
│   ├── Dockerfile
│   └── tsconfig.json
├── k8s/                      # Kubernetes manifests (deployments, services, ingress)
├── prometheus/               # Prometheus config
├── grafana/                  # Grafana provisioners & JSON dashboards
├── docker-compose.yml        # Multi-container local orchestration
└── README.md                 # Project README
```

---

## 🚀 Getting Started (Docker Compose)

The easiest way to launch the entire ecosystem (Frontend, Backend, PostgreSQL, Redis, Prometheus, and Grafana) is using Docker Compose.

### 1. Build and Run Services
From the root directory:
```bash
docker compose up --build
```

### 2. Port Allocation Map
- **Frontend Portal**: [http://localhost:3000](http://localhost:3000)
- **Backend API**: [http://localhost:3001](http://localhost:3001)
- **Prometheus Dashboard**: [http://localhost:9090](http://localhost:9090)
- **Grafana Metrics**: [http://localhost:3002](http://localhost:3002) (Default Login: `admin` / `admin`)

---

## 📈 Monitoring & Metrics

ZKAuth is instrumented with Prometheus endpoints. 

### Metrics Scraped
1. `zkauth_auth_latency_seconds`: Histogram tracking authentication flow speeds.
2. `zkauth_verification_latency_seconds`: Histogram tracking Schnorr proof validation latency (averages < 10ms).
3. `zkauth_security_events_total`: Cumulative counter of incidents logged by type (e.g. `REPLAY_ATTACK`, `GEOGRAPHIC_ANOMALY`).
4. `zkauth_active_users`: Gauge of currently active user sessions.
