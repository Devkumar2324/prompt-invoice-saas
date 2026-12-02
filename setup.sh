#!/usr/bin/env bash
# Quick start for PromptToInvoice
# Run: ./setup.sh
set -e

echo "=== PromptToInvoice — Setup ==="

# 1. Check for package manager
if command -v bun >/dev/null 2>&1; then
  PM="bun"
elif command -v npm >/dev/null 2>&1; then
  PM="npm"
else
  echo "Error: neither bun nor npm is installed. Install one first:"
  echo "  bun:  https://bun.sh"
  echo "  npm:  comes with Node.js — https://nodejs.org"
  exit 1
fi
echo "Using package manager: $PM"

# 2. Install dependencies
echo ""
echo "--- Installing dependencies..."
if [ "$PM" = "bun" ]; then
  bun install
else
  npm install
fi

# 3. Create .env if missing
if [ ! -f .env ]; then
  echo ""
  echo "--- Creating .env from .env.example..."
  cp .env.example .env
  SECRET=$(openssl rand -base64 32 2>/dev/null || echo "change-me-$(date +%s)")
  # Replace the placeholder secret with a generated one
  if [[ "$OSTYPE" == "darwin"* ]]; then
    sed -i '' "s|change-me-to-a-long-random-string|$SECRET|g" .env
  else
    sed -i "s|change-me-to-a-long-random-string|$SECRET|g" .env
  fi
  echo "✓ .env created with a generated NEXTAUTH_SECRET."
  echo "  Edit .env to add GEMINI_API_KEY, STRIPE_*, RESEND_API_KEY when ready."
else
  echo "✓ .env already exists, keeping your settings."
fi

# 4. Push Prisma schema
echo ""
echo "--- Creating database tables..."
if [ "$PM" = "bun" ]; then
  bun run db:push
else
  npm run db:push
fi

# 5. Done
echo ""
echo "✅ Setup complete!"
echo ""
echo "Next steps:"
echo "  1. Start the dev server:"
if [ "$PM" = "bun" ]; then
  echo "     bun run dev"
else
  echo "     npm run dev"
fi
echo "  2. Open http://localhost:3000"
echo "  3. Sign up and create your first invoice."
echo ""
echo "To enable AI generation, email delivery, and Stripe billing,"
echo "edit .env and add the matching API keys (see README.md)."
