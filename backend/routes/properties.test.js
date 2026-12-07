const express = require("express");
const request = require("supertest");

// WEEK 11: tests for the properties routes
// We swap the real database for a fake one, so these tests
// don't need Docker or MySQL running.
jest.mock("../db", () => ({ query: jest.fn() }));

const pool = require("../db");
const propertiesRouter = require("./properties");

// a tiny version of our backend with just the properties routes
const app = express();
app.use("/api/properties", propertiesRouter);

// two fake houses to use in the tests
const house1 = { L_ListingID: "111", L_City: "Irvine", L_SystemPrice: 500000 };
const house2 = { L_ListingID: "222", L_City: "Irvine", L_SystemPrice: 750000 };

// FUNCTION: fakeListResults
// The list route asks the database 2 things: how many houses match, then the houses.
// This tells the fake database what to answer for both.
function fakeListResults(total, rows) {
  pool.query
    .mockResolvedValueOnce([[{ total: total }]])
    .mockResolvedValueOnce([rows]);
}

// before each test, clear out what the fake database remembers
// and hide the error messages the routes print, so the terminal stays clean
beforeEach(() => {
  pool.query.mockReset();
  jest.spyOn(console, "error").mockImplementation(() => {});
  jest.spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});


// ---------- GET /api/properties ----------

describe("GET /api/properties", () => {
  // TEST: no filters gives back the houses, page 1, 20 per page
  test("returns houses with the default page size", async () => {
    fakeListResults(2, [house1, house2]);

    const res = await request(app).get("/api/properties");

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(2);
    expect(res.body.limit).toBe(20);
    expect(res.body.offset).toBe(0);
    expect(res.body.results).toHaveLength(2);
  });

  // TEST: limit and offset get sent to the database
  test("uses limit and offset for pagination", async () => {
    fakeListResults(100, [house1]);

    const res = await request(app).get("/api/properties?limit=10&offset=20");

    expect(res.status).toBe(200);
    expect(res.body.limit).toBe(10);
    expect(res.body.offset).toBe(20);

    // the 2nd database call is the one that gets the houses
    // its values should be limit and offset
    const houseValues = pool.query.mock.calls[1][1];
    expect(houseValues).toEqual([10, 20]);
  });

  // TEST: city filter ignores uppercase/lowercase and extra spaces
  test("filters by city", async () => {
    fakeListResults(1, [house1]);

    const res = await request(app).get("/api/properties?city=%20Irvine%20");

    expect(res.status).toBe(200);
    const sql = pool.query.mock.calls[0][0];
    const values = pool.query.mock.calls[0][1];
    expect(sql).toContain("LOWER(TRIM(L_City)) = LOWER(TRIM(?))");
    expect(values).toEqual(["Irvine"]);
  });

  // TEST: zipcode filter
  test("filters by zipcode", async () => {
    fakeListResults(1, [house1]);

    const res = await request(app).get("/api/properties?zipcode=90046");

    expect(res.status).toBe(200);
    expect(pool.query.mock.calls[0][0]).toContain("L_Zip = ?");
    expect(pool.query.mock.calls[0][1]).toEqual(["90046"]);
  });

  // TEST: min and max price filters
  test("filters by min and max price", async () => {
    fakeListResults(1, [house1]);

    const res = await request(app).get("/api/properties?minPrice=100000&maxPrice=900000");

    expect(res.status).toBe(200);
    const sql = pool.query.mock.calls[0][0];
    expect(sql).toContain("L_SystemPrice >= ?");
    expect(sql).toContain("L_SystemPrice <= ?");
    expect(pool.query.mock.calls[0][1]).toEqual([100000, 900000]);
  });

  // TEST: beds and baths filters
  test("filters by beds and baths", async () => {
    fakeListResults(1, [house1]);

    const res = await request(app).get("/api/properties?beds=3&baths=2");

    expect(res.status).toBe(200);
    const sql = pool.query.mock.calls[0][0];
    expect(sql).toContain("L_Keyword2 >= ?");
    expect(sql).toContain("LM_Dec_3 >= ?");
    expect(pool.query.mock.calls[0][1]).toEqual([3, 2]);
  });

  // TEST: no filters means no WHERE part in the search
  test("has no WHERE when there are no filters", async () => {
    fakeListResults(0, []);

    await request(app).get("/api/properties");

    expect(pool.query.mock.calls[0][0]).not.toContain("WHERE");
  });

  // TEST: bad inputs get a 400 and never reach the database
  // each row is: the bad link, and why it's bad
  test.each([
    ["/api/properties?limit=0", "limit too small"],
    ["/api/properties?limit=101", "limit too big"],
    ["/api/properties?limit=abc", "limit not a number"],
    ["/api/properties?offset=-1", "offset below 0"],
    ["/api/properties?zipcode=123", "zipcode not 5 digits"],
    ["/api/properties?minPrice=-5", "minPrice below 0"],
    ["/api/properties?maxPrice=abc", "maxPrice not a number"],
    ["/api/properties?minPrice=900000&maxPrice=100000", "min bigger than max"],
    ["/api/properties?beds=2.5", "beds not a whole number"],
    ["/api/properties?baths=abc", "baths not a number"],
    ["/api/properties?city=%20%20%20", "city is only spaces"],
    ["/api/properties?city=" + "a".repeat(101), "city too long"],
    ["/api/properties?city=Irvine&city=Tustin", "city given twice"],
  ])("returns 400 for %s (%s)", async (url) => {
    const res = await request(app).get(url);

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
    expect(pool.query).not.toHaveBeenCalled();
  });

  // TEST: if the database breaks, send a 500
  test("returns 500 when the database fails", async () => {
    pool.query.mockRejectedValueOnce(new Error("database down"));

    const res = await request(app).get("/api/properties");

    expect(res.status).toBe(500);
    expect(res.body.error).toBe("Failed to fetch properties");
  });
});


// ---------- GET /api/properties/:id ----------

describe("GET /api/properties/:id", () => {
  // TEST: a real ID gives back that house
  test("returns one house", async () => {
    pool.query.mockResolvedValueOnce([[house1]]);

    const res = await request(app).get("/api/properties/111");

    expect(res.status).toBe(200);
    expect(res.body.L_ListingID).toBe("111");
  });

  // TEST: an ID that doesn't exist gives a 404
  test("returns 404 when the house doesn't exist", async () => {
    pool.query.mockResolvedValueOnce([[]]);

    const res = await request(app).get("/api/properties/999");

    expect(res.status).toBe(404);
  });

  // TEST: a weird ID gives a 400 and never reaches the database
  test("returns 400 for an ID with weird symbols", async () => {
    const res = await request(app).get("/api/properties/bad$id");

    expect(res.status).toBe(400);
    expect(pool.query).not.toHaveBeenCalled();
  });

  // TEST: an ID that's too long gives a 400
  test("returns 400 for an ID that's too long", async () => {
    const res = await request(app).get("/api/properties/" + "a".repeat(51));

    expect(res.status).toBe(400);
  });

  // TEST: if the database breaks, send a 500
  test("returns 500 when the database fails", async () => {
    pool.query.mockRejectedValueOnce(new Error("database down"));

    const res = await request(app).get("/api/properties/111");

    expect(res.status).toBe(500);
  });
});


// ---------- GET /api/properties/:id/openhouses ----------

describe("GET /api/properties/:id/openhouses", () => {
  // TEST: a house with open houses gives back the list
  test("returns the open houses", async () => {
    const openHouse = { L_ListingID: "111", OpenHouseDate: "2026-12-12" };
    pool.query
      .mockResolvedValueOnce([[{ L_ListingID: "111" }]]) // the house exists
      .mockResolvedValueOnce([[openHouse]]);             // its open houses

    const res = await request(app).get("/api/properties/111/openhouses");

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });

  // TEST: a house with no open houses gives back an empty list, not an error
  test("returns an empty list when there are no open houses", async () => {
    pool.query
      .mockResolvedValueOnce([[{ L_ListingID: "111" }]])
      .mockResolvedValueOnce([[]]);

    const res = await request(app).get("/api/properties/111/openhouses");

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  // TEST: a house that doesn't exist gives a 404
  test("returns 404 when the house doesn't exist", async () => {
    pool.query.mockResolvedValueOnce([[]]);

    const res = await request(app).get("/api/properties/999/openhouses");

    expect(res.status).toBe(404);
  });

  // TEST: a weird ID gives a 400
  test("returns 400 for an ID with weird symbols", async () => {
    const res = await request(app).get("/api/properties/bad$id/openhouses");

    expect(res.status).toBe(400);
    expect(pool.query).not.toHaveBeenCalled();
  });

  // TEST: if the database breaks, send a 500
  test("returns 500 when the database fails", async () => {
    pool.query.mockRejectedValueOnce(new Error("database down"));

    const res = await request(app).get("/api/properties/111/openhouses");

    expect(res.status).toBe(500);
  });
});