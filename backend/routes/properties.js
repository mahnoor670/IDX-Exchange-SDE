const express = require("express");
const pool = require("../db");

const router = express.Router();

// the only filters this route accepts
const allowed = ["city", "zipcode", "minPrice", "maxPrice", "beds", "baths", "limit", "offset"];

// WEEK 3: get a page of properties, with optional filters
router.get("/", async (req, res) => {
  try {
    // WHY: if someone sends the same filter twice (like 2 cities), the code below would crash
    for (const key of allowed) {
      if (req.query[key] !== undefined && typeof req.query[key] !== "string") {
        return res.status(400).json({ error: `${key} can only be provided once` });
      }
    }

    // default to 20 houses per page, starting at the first house
    let limit;
    if (req.query.limit === undefined) {
      limit = 20;
    } else {
      limit = Number(req.query.limit);
    }

    let offset;
    if (req.query.offset === undefined) {
      offset = 0;
    } else {
      offset = Number(req.query.offset);
    }

    // WHY max 100: so nobody can ask for all 55,000 houses at once and slow everything down
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      return res.status(400).json({ error: "limit must be a whole number between 1 and 100" });
    }

    if (!Number.isInteger(offset) || offset < 0) {
      return res.status(400).json({ error: "offset must be a whole number 0 or greater" });
    }

    // QUERY BUILDING: we add one filter at a time
    // conditions = the SQL parts, like "L_Zip = ?"
    // values = what goes in each ? spot
    // WHY the ? marks: they keep the user's typing separate from the SQL,
    // so nobody can type SQL code into the search box to mess with the database
    const conditions = [];
    const values = [];

    if (req.query.city) {
      const city = req.query.city.trim();
      if (city.length === 0 || city.length > 100) {
        return res.status(400).json({ error: "city must be between 1 and 100 characters" });
      }
      // WHY LOWER and TRIM: the data has "irvine", "Irvine", and "IRVINE " all mixed up,
      // so this makes them all match
      conditions.push("LOWER(TRIM(L_City)) = LOWER(TRIM(?))");
      values.push(city);
    }

    // WHY minPrice is out here: the maxPrice part needs it to check min isn't bigger than max
    let minPrice;
    if (req.query.minPrice) {
      minPrice = Number(req.query.minPrice);
      if (isNaN(minPrice) || minPrice < 0) {
        return res.status(400).json({ error: "minPrice must be a number 0 or greater" });
      }
      conditions.push("L_SystemPrice >= ?");
      values.push(minPrice);
    }

    if (req.query.maxPrice) {
      const maxPrice = Number(req.query.maxPrice);
      if (isNaN(maxPrice) || maxPrice < 0) {
        return res.status(400).json({ error: "maxPrice must be a number 0 or greater" });
      }
      if (minPrice !== undefined && minPrice > maxPrice) {
        return res.status(400).json({ error: "minPrice cannot be greater than maxPrice" });
      }
      conditions.push("L_SystemPrice <= ?");
      values.push(maxPrice);
    }

    if (req.query.zipcode) {
      const zipcode = req.query.zipcode.trim();
      if (!/^\d{5}$/.test(zipcode)) {
        return res.status(400).json({ error: "zipcode must be a 5 digit number" });
      }
      conditions.push("L_Zip = ?");
      values.push(zipcode);
    }

    // WHY >= : if you pick 3 beds, you'd also want to see 4 and 5 bed houses
    if (req.query.beds) {
      const beds = Number(req.query.beds);
      if (!Number.isInteger(beds) || beds < 0) {
        return res.status(400).json({ error: "beds must be a whole number 0 or greater" });
      }
      conditions.push("L_Keyword2 >= ?");
      values.push(beds);
    }

    if (req.query.baths) {
      const baths = Number(req.query.baths);
      if (isNaN(baths) || baths < 0) {
        return res.status(400).json({ error: "baths must be a number 0 or greater" });
      }
      conditions.push("LM_Dec_3 >= ?");
      values.push(baths);
    }

    // put all the filters together with AND, so a house has to match all of them
    // WHY the if: if there are no filters, we don't need a WHERE at all
    let where;
    if (conditions.length > 0) {
      where = "WHERE " + conditions.join(" AND ");
    } else {
      where = "";
    }

    // WHY 2 queries: the first counts all the matches (for "Showing 1-20 of 487"),
    // the second only gets the houses for this page
    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM rets_property ${where}`,
      values
    );
    const total = countRows[0].total;

    // WHY ORDER BY: so the houses always come back in the same order,
    // and the same house doesn't show up on 2 different pages
    const [rows] = await pool.query(
      `SELECT * FROM rets_property ${where} ORDER BY L_ListingID LIMIT ? OFFSET ?`,
      [...values, limit, offset]
    );

    res.json({ total, limit, offset, results: rows });
  } catch (err) {
    console.error("GET /api/properties failed:", err);
    res.status(500).json({ error: "Failed to fetch properties" });
  }
});


// WEEK 4: get all open houses for one property
// WHY this is above /:id: Express checks routes in order,
// so /:id could grab this link by mistake if it came first
router.get("/:id/openhouses", async (req, res) => {
  try {
    // grab the house ID from the URL
    const id = req.params.id;

    // WHY: stops weird or super long IDs before they reach the database
    if (!/^[A-Za-z0-9-]{1,50}$/.test(id)) {
      return res.status(400).json({ error: "Listing ID must be 1-50 letters, numbers, or dashes" });
    }

    // WHY check the house first: so we can tell "this house doesn't exist" (404)
    // apart from "this house just has no open houses" (empty list)
    const [matches] = await pool.query(
      "SELECT L_ListingID FROM rets_property WHERE L_ListingID = ?",
      [id]
    );

    if (matches.length === 0) {
      return res.status(404).json({ error: "No property found with given ID" });
    }

    // get this house's open houses, sorted by date and start time
    const [openHouses] = await pool.query(
      "SELECT * FROM rets_openhouse WHERE L_ListingID = ? ORDER BY OpenHouseDate, OH_StartTime",
      [id]
    );

    // send back the list, an empty list just means no open houses
    res.json(openHouses);
  } catch (err) {
    // print the error in the terminal and tell the user something broke
    console.error("GET /api/properties/:id/openhouses failed:", err);
    res.status(500).json({ error: "Failed to fetch open houses" });
  }
});


// WEEK 4: get one property by ID
router.get("/:id", async (req, res) => {
  try {
    // grab the house ID from the URL
    const id = req.params.id;

    // WHY: stops weird or super long IDs before they reach the database
    if (!/^[A-Za-z0-9-]{1,50}$/.test(id)) {
      return res.status(400).json({ error: "Listing ID must be 1-50 letters, numbers, or dashes" });
    }

    // get all the info about this house
    const [matches] = await pool.query(
      "SELECT * FROM rets_property WHERE L_ListingID = ?",
      [id]
    );

    // send a 404 if the house doesn't exist
    if (matches.length === 0) {
      return res.status(404).json({ error: "No property found with ID given" });
    }

    // send back the house
    res.json(matches[0]);
  } catch (err) {
    // print the error in the terminal and tell the user something broke
    console.error("GET /api/properties/:id failed:", err);
    res.status(500).json({ error: "Failed to fetch property" });
  }
});


module.exports = router;