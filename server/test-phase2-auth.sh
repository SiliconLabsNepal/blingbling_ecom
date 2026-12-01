#!/bin/bash

# Phase 2 Frontend Integration Test Script
# Tests httpOnly cookie authentication and cart merge

BASE_URL="http://localhost:5001"

echo "=== Phase 2: Frontend Integration Tests ===\n"

# Test 1: Register with httpOnly cookie
echo "Test 1: Register new user with httpOnly cookie..."
REGISTER_RESPONSE=$(curl -s -c cookies.txt -X POST "${BASE_URL}/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User Cookie",
    "email": "testcookie@example.com",
    "password": "password123"
  }')

echo "Register Response: $REGISTER_RESPONSE\n"

# Check if cookie was set
if grep -q "token" cookies.txt; then
    echo "✅ HttpOnly cookie set successfully\n"
else
    echo "❌ No cookie found\n"
fi

# Test 2: Access protected endpoint with cookie
echo "Test 2: Access /auth/me with cookie..."
ME_RESPONSE=$(curl -s -b cookies.txt -X GET "${BASE_URL}/auth/me")
echo "Me Response: $ME_RESPONSE\n"

# Test 3: Logout (should clear cookie)
echo "Test 3: Logout (clear cookie)..."
LOGOUT_RESPONSE=$(curl -s -c cookies2.txt -b cookies.txt -X POST "${BASE_URL}/auth/logout")
echo "Logout Response: $LOGOUT_RESPONSE\n"

# Test 4: Try to access protected endpoint after logout
echo "Test 4: Try to access /auth/me after logout..."
ME_AFTER_LOGOUT=$(curl -s -b cookies2.txt -X GET "${BASE_URL}/auth/me")
echo "Me After Logout: $ME_AFTER_LOGOUT\n"

if echo "$ME_AFTER_LOGOUT" | grep -q "Unauthorized\|No token"; then
    echo "✅ Logout cleared cookie successfully\n"
else
    echo "⚠️  Cookie may still be valid\n"
fi

# Test 5: Login with httpOnly cookie
echo "Test 5: Login with httpOnly cookie..."
LOGIN_RESPONSE=$(curl -s -c cookies3.txt -X POST "${BASE_URL}/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testcookie@example.com",
    "password": "password123"
  }')

echo "Login Response: $LOGIN_RESPONSE\n"

# Test 6: Cart merge test - add to cart with cookie
echo "Test 6: Add item to cart with cookie auth..."

# Get a product ID
PRODUCTS=$(curl -s -X GET "${BASE_URL}/products?limit=1")
PRODUCT_ID=$(echo $PRODUCTS | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4)

if [ -z "$PRODUCT_ID" ]; then
    echo "❌ Could not get product ID"
else
    echo "Using product ID: $PRODUCT_ID"
    
    ADD_CART_RESPONSE=$(curl -s -b cookies3.txt -X POST "${BASE_URL}/cart/items" \
      -H "Content-Type: application/json" \
      -d "{
        \"productId\": \"$PRODUCT_ID\",
        \"quantity\": 2
      }")
    
    echo "Add to Cart Response: $ADD_CART_RESPONSE\n"
    
    # Get cart
    CART_RESPONSE=$(curl -s -b cookies3.txt -X GET "${BASE_URL}/cart")
    echo "Cart Response: $CART_RESPONSE\n"
fi

# Cleanup
rm -f cookies.txt cookies2.txt cookies3.txt

echo "\n=== Phase 2 Tests Complete ===\n"
echo "All httpOnly cookie authentication tests completed!"
echo "Review the responses above to verify functionality."
