#!/bin/bash

# Cart API Integration Test Script
# This script tests all cart endpoints

BASE_URL="http://localhost:5001"
TOKEN=""

echo "=== Cart API Integration Tests ===\n"

# Step 1: Login to get token
echo "Step 1: Logging in to get auth token..."
LOGIN_RESPONSE=$(curl -s -X POST "${BASE_URL}/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@blingbling.com",
    "password": "admin123"
  }')

echo "Login Response: $LOGIN_RESPONSE\n"

# Extract token from response (assuming JSON response with token field)
TOKEN=$(echo $LOGIN_RESPONSE | grep -o '"token":"[^"]*' | cut -d'"' -f4)

if [ -z "$TOKEN" ]; then
    echo "❌ ERROR: Failed to get auth token. Login may have failed."
    echo "Response: $LOGIN_RESPONSE"
    exit 1
fi

echo "✅ Successfully logged in. Token obtained.\n"

# Step 2: Get cart (should be empty initially or return existing cart)
echo "Step 2: Getting cart..."
CART_RESPONSE=$(curl -s -X GET "${BASE_URL}/cart" \
  -H "Authorization: Bearer $TOKEN")

echo "Cart Response: $CART_RESPONSE\n"

# Step 3: Add item to cart
echo "Step 3: Adding item to cart..."
# First, get a product ID to add
PRODUCTS_RESPONSE=$(curl -s -X GET "${BASE_URL}/products?limit=1")
PRODUCT_ID=$(echo $PRODUCTS_RESPONSE | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4)

if [ -z "$PRODUCT_ID" ]; then
    echo "❌ ERROR: Could not get product ID"
    exit 1
fi

echo "Using product ID: $PRODUCT_ID"

ADD_RESPONSE=$(curl -s -X POST "${BASE_URL}/cart/items" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"productId\": \"$PRODUCT_ID\",
    \"quantity\": 2
  }")

echo "Add to Cart Response: $ADD_RESPONSE\n"

# Step 4: Get cart again (should have 1 item)
echo "Step 4: Getting cart after adding item..."
CART_RESPONSE=$(curl -s -X GET "${BASE_URL}/cart" \
  -H "Authorization: Bearer $TOKEN")

echo "Cart Response: $CART_RESPONSE\n"

# Extract cart item ID for next tests
ITEM_ID=$(echo $CART_RESPONSE | grep -o '"id":"[^"]*' | sed -n '2p' | cut -d'"' -f4)

if [ -z "$ITEM_ID" ]; then
    echo "⚠️  WARNING: Could not get cart item ID for update/remove tests"
else
    echo "Cart Item ID: $ITEM_ID\n"
    
    # Step 5: Update cart item quantity
    echo "Step 5: Updating cart item quantity..."
    UPDATE_RESPONSE=$(curl -s -X PUT "${BASE_URL}/cart/items/${ITEM_ID}" \
      -H "Authorization: Bearer $TOKEN" \
      -H "Content-Type: application/json" \
      -d '{
        "quantity": 3
      }')
    
    echo "Update Response: $UPDATE_RESPONSE\n"
    
    # Step 6: Get cart again (should show updated quantity)
    echo "Step 6: Getting cart after update..."
    CART_RESPONSE=$(curl -s -X GET "${BASE_URL}/cart" \
      -H "Authorization: Bearer $TOKEN")
    
    echo "Cart Response: $CART_RESPONSE\n"
fi

# Step 7: Clear cart
echo "Step 7: Clearing cart..."
CLEAR_RESPONSE=$(curl -s -X DELETE "${BASE_URL}/cart" \
  -H "Authorization: Bearer $TOKEN")

echo "Clear Cart Response: $CLEAR_RESPONSE\n"

# Step 8: Get cart again (should be empty)
echo "Step 8: Getting cart after clearing..."
CART_RESPONSE=$(curl -s -X GET "${BASE_URL}/cart" \
  -H "Authorization: Bearer $TOKEN")

echo "Cart Response: $CART_RESPONSE\n"

# Step 9: Test merge cart
echo "Step 9: Testing cart merge..."
MERGE_RESPONSE=$(curl -s -X POST "${BASE_URL}/cart/merge" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"items\": [
      {
        \"productId\": \"$PRODUCT_ID\",
        \"quantity\": 1
      }
    ]
  }")

echo "Merge Cart Response: $MERGE_RESPONSE\n"

# Step 10: Final cart check
echo "Step 10: Final cart check after merge..."
CART_RESPONSE=$(curl -s -X GET "${BASE_URL}/cart" \
  -H "Authorization: Bearer $TOKEN")

echo "Final Cart Response: $CART_RESPONSE\n"

echo "\n=== Test Complete ===\n"
echo "All cart API endpoints have been tested!"
echo "Review the responses above to verify functionality."
