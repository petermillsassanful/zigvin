# ZIGVIN Storefront

The storefront is a static HTML, CSS and JavaScript site. Serve the project over HTTP to load its ES modules and connect checkout to the live order tracking API.

## ZIGVIN Tracking Server

### Setup:
```bash
cd tracking-server
npm install
npm start
```

Server runs on http://localhost:3001

### Test:
```bash
curl http://localhost:3001/api/orders/track?trackingNumber=ZGV-20241115-A3F9K2
```

### Update Order Status:
```bash
curl -X PUT http://localhost:3001/api/orders/status \
  -H "Content-Type: application/json" \
  -H "x-admin-key: YOUR_ADMIN_API_KEY" \
  -d '{"trackingNumber":"ZGV-...", "status":"Shipped"}'
```
