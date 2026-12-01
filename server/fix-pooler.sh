#!/bin/bash
# Fix Supabase pooler prepared statement error
# Adds pgbouncer=true flag to DATABASE_URL

cd "$(dirname "$0")"

# Check current DATABASE_URL
CURRENT_URL=$(grep "^DATABASE_URL=" .env | cut -d'"' -f2)

if [ -z "$CURRENT_URL" ]; then
    echo "❌ DATABASE_URL not found in .env"
    exit 1
fi

# Check if already has pgbouncer flag
if echo "$CURRENT_URL" | grep -q "pgbouncer=true"; then
    echo "✅ DATABASE_URL already has pgbouncer=true flag"
    exit 0
fi

# Add pgbouncer=true to the URL
if echo "$CURRENT_URL" | grep -q "?"; then
    # URL already has query params, append with &
    NEW_URL="${CURRENT_URL}&pgbouncer=true"
else
    # No query params, add with ?
    NEW_URL="${CURRENT_URL}?pgbouncer=true"
fi

# Update .env file
sed -i.bak "s|^DATABASE_URL=.*|DATABASE_URL=\"${NEW_URL}\"|" .env

echo "✅ Updated DATABASE_URL with pgbouncer=true flag"
echo ""
echo "Old: $CURRENT_URL"
echo "New: $NEW_URL"
echo ""
echo "⚠️  Important: Restart your server for changes to take effect!"
