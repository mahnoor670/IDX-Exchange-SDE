# IDX Exchange Property Search

A real estate search app. Search 55,000+ California listings, filter by city, ZIP, price, beds, and baths, open a house to see its photos, map, and open houses, and save favorites.

![Screenshot](screenshot.png)

## Tech Stack
- **Frontend:** React 19, React Router 7
- **Backend:** Node.js, Express 5
- **Database:** MySQL 8 (in Docker)
- **Testing:** Jest, React Testing Library, Supertest

**Flow:** React (port 3000) → Express API (port 5000) → MySQL (port 3306)

## Setup
1. Install Node.js, Docker Desktop, and Git
2. Get the code:
   ```
   git clone https://github.com/mahnoor670/IDX-Exchange-SDE.git
   cd IDX-Exchange-SDE
   ```
3. Start MySQL and load the data:
   ```
   docker run --name idx-mysql-local -e MYSQL_ROOT_PASSWORD=root -e MYSQL_DATABASE=rets -p 3306:3306 -d mysql:8.0
   docker exec -i idx-mysql-local mysql -uroot -proot rets < sql/rets_property.sql
   docker exec -i idx-mysql-local mysql -uroot -proot rets < sql/rets_openhouse.sql
   ```
4. Make `backend/.env`:
   ```
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=root
   DB_NAME=rets
   PORT=5000
   ```
5. Make `frontend/.env` with a Google Maps Embed API key:
   ```
   REACT_APP_GOOGLE_MAPS_API_KEY=your_key_here
   ```
6. Start both, in 2 separate terminals from the project folder:
   ```
   cd backend && npm install && npm run dev
   ```
   ```
   cd frontend && npm install && npm start
   ```
7. Run the tests: `npm test` in `backend` and `frontend`

## API

**GET /api/properties** - a page of houses. Filters: `city`, `zipcode`, `minPrice`, `maxPrice`, `beds`, `baths`, `limit`, `offset`
```
GET /api/properties?city=Irvine&beds=3&limit=20
```
```json
{ "total": 487, "limit": 20, "offset": 0, "results": [ { "L_ListingID": "1000291026", "L_City": "Irvine" } ] }
```
Bad input returns a 400, like `{ "error": "zipcode must be a 5 digit number" }`.

**GET /api/properties/:id** - one house
```
GET /api/properties/1000291026
```
```json
{ "L_ListingID": "1000291026", "L_Address": "123 Main St", "L_City": "Irvine", "L_SystemPrice": 899000 }
```
Returns a 404 if no house has that ID.

**GET /api/properties/:id/openhouses** - that house's open houses
```
GET /api/properties/1000291026/openhouses
```
```json
[ { "OpenHouseDate": "2026-12-12", "OH_StartTime": "13:00:00", "OH_EndTime": "16:00:00" } ]
```
Returns `[]` if there are none, or a 404 if the house doesn't exist.

## Database
- **rets_property:** one row per house (address, price, beds, baths, sqft, photos, location)
- **rets_openhouse:** one row per open house (date, times, and `all_data`, which holds the remarks)
- They connect by `L_ListingID`. One house can have many open houses.

## Known Issues
- Old photo links expire, so some houses show "No photo"
- Some houses are missing a price, beds, or a location. The app skips those instead of showing "null"
- Adding indexes needs `SET SESSION sql_mode = '';` first because of a bad default in the provided data

## Future Improvements
- Sorting
- Deploy it online
- Save favorites to the database instead of the browser