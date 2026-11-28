# ZIGVIN Tracking Server

## Setup:
```bash
cd tracking-server
npm install
npm start
```

Server runs on http://localhost:3001

## Test:
```bash
curl http://localhost:3001/api/orders/track?trackingNumber=ZGV-20241115-A3F9K2
```

## Admin Status Update:
```bash
curl -X PUT http://localhost:3001/api/orders/status \
  -H "Content-Type: application/json" \
  -d '{"trackingNumber":"ZGV-...", "status":"Shipped", "adminKey":"zigvin-admin-2024"}'
```
