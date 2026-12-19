# ChatEmbed Build Status

## Current Repo State
- The repo is connected and clean on `main`
- Deployment appears to be based on static HTML/JS files
- Current product naming is mixed between `ChatEmbed` and `EmbedEase`
- There is no `package.json`, framework app structure, or server runtime in this repo yet

## What Exists Today
- `index.html`: marketing/landing page
- `pricing.html`: pricing page
- `app.html`: browser-only dashboard and auth UI
- `widget.js`: embeddable chat widget script
- `supabase-setup.sql`: initial database schema and RLS setup
- `add-columns.sql`: follow-up schema changes

## Main Gaps Vs PRD
- No real app framework for scaling dashboard/product development
- No backend application for crawling, ingestion, RAG, billing, or secure server logic
- No website training pipeline yet
- No Stripe subscription implementation
- No durable analytics pipeline
- No agency/reseller architecture
- Branding is inconsistent across files

## Recommended MVP Target
Build a real v1 around:
- Next.js dashboard app
- Supabase auth and Postgres
- Server routes for chat, ingestion, and usage tracking
- Embeddable widget served from the app or CDN
- Stripe billing for Starter and Growth
- Basic bot analytics and lead capture

## Recommended Build Order
1. Create a proper Next.js app foundation in this repo
2. Normalize branding to `ChatEmbed`
3. Move auth and dashboard into real app routes
4. Add bot CRUD and settings persistence
5. Add URL ingestion and knowledge source storage
6. Add chat API and retrieval pipeline
7. Connect widget to the live API
8. Add billing and usage limits

## Immediate Next Milestone
One user can sign up, create one bot, save branding/settings, get an embed code, and have the widget answer from stored bot configuration.
