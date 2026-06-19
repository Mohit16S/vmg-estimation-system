# VMG Estimation System

Production-ready V1 estimate app for VMG Marbles & Granite using HTML, Bootstrap, vanilla JavaScript, Express, MySQL, and PDFKit.

## Features

- Simple username/password login
- Dashboard with recent estimates and today's count
- Material add, edit, delete, and list
- Direct area, dimensions, and running feet calculations
- Slab area and slab requirement calculation
- Negotiated final rate with minimum-rate warning
- GST, transport, loading, and unloading charges
- Professional estimate preview
- PDF estimate download and reprint
- Estimate history with search by estimate number, material, and date

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create the MySQL database:

```bash
mysql -u root -p < database/schema.sql
```

3. Create `.env` from the example and update credentials:

```bash
cp .env.example .env
```

4. Start the server:

```bash
npm start
```

5. Open the app:

```text
http://localhost:3000
```

Default login from `.env.example`:

```text
Username: admin
Password: admin123
```

## Project Structure

```text
frontend/
  index.html
  dashboard.html
  estimate.html
  materials.html
  history.html
  css/
  js/
backend/
  server.js
  routes/
  controllers/
  models/
  middleware/
database/
  schema.sql
```
