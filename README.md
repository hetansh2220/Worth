<p align="center">
  <img src="Client/public/logo.png" alt="Worth logo" width="120" />
</p>

<h1 align="center">Worth</h1>

<p align="center">
  We're building Worth, a platform where anyone can create their own market around their time, attention, knowledge, or community. People decide what they offer, how others can access them, and what it's worth.
</p>

## Architecture

```mermaid
flowchart LR
  subgraph Client["Client — Next.js"]
    UI["Pages & Components"]
    API["API Clients"]
    Privy["Privy Wallet/Auth"]
    SolanaJS["Solana Web3.js + Anchor IDL"]

    UI --> API
    UI --> Privy
    UI --> SolanaJS
  end

  subgraph Server["Server — Bun + Hono"]
    Routes["HTTP Routes"]
    Auth["Auth Middleware"]
    Controllers["Controllers"]
    Chat["Chat Realtime/Polling"]
    Helpers["Solana, Meteora & Escrow Helpers"]

    Routes --> Auth --> Controllers
    Controllers --> Chat
    Controllers --> Helpers
  end

  DB[("PostgreSQL + Drizzle ORM")]

  subgraph Solana["Solana Network"]
    RPC["Solana RPC"]
    Meteora["Meteora DBC Pools"]
    Tokens["Creator SPL Tokens + USDC"]
    Worth["Worth Anchor Program\nEscrow: Create / Release / Refund"]
  end

  PrivyService["Privy"]
  Pinata["Pinata/IPFS\nToken Metadata"]
  Cloudinary["Cloudinary\nAvatars"]
  X["X OAuth"]

  API --> Routes
  Controllers --> DB
  Helpers --> RPC
  Helpers --> Meteora
  Helpers --> Worth
  Helpers --> Tokens

  Privy --> PrivyService
  Controllers --> Pinata
  Controllers --> Cloudinary
  Controllers --> X

  SolanaJS --> RPC
  SolanaJS --> Meteora
  SolanaJS --> Worth
```

