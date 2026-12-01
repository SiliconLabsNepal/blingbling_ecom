#!/bin/bash
# Add DIRECT_URL to .env file for Supabase migrations

# This script adds the DIRECT_URL configuration to your .env file
# It uses the same connection string as DATABASE_URL but with port 5432 instead of 6543

cd "$(dirname "$0")"

# Check if DIRECT_URL already exists
if grep -q "DIRECT_URL" .env; then
    echo "⚠️  DIRECT_URL already exists in .env"
    echo "Current value:"
    grep "DIRECT_URL" .env
    exit 0
fi

# Add DIRECT_URL after DATABASE_URL
# Convert port 6543 to 5432
DIRECT_URL=$(grep "DATABASE_URL" .env | sed 's/DATABASE_URL/DIRECT_URL/' | sed 's/:6543\//:5432\//')

if [ -z "$DIRECT_URL" ]; then
    echo "❌ Could not find DATABASE_URL in .env"
    exit 1
fi

# Add a comment and the DIRECT_URL
echo "" >> .env
echo "# Direct connection for Prisma migrations (Session Mode - port 5432)" >> .env
echo "$DIRECT_URL" >> .env

echo "✅ Successfully added DIRECT_URL to .env"
echo ""
echo "Added:"
echo "$DIRECT_URL"
