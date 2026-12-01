# Week 9: Making Searches Faster

## The search I tested
Houses in ZIP 90046, $500k to $3M, 3+ beds.

## What EXPLAIN shows
- **type**: how MySQL searches (ALL = checks every house, ref/range = uses a shortcut)
- **possible_keys**: shortcuts it could use
- **key**: the shortcut it picked
- **rows**: how many houses it has to look at (smaller = faster)
- **filtered**: % of those houses that match
- **Extra**: extra notes

## Before
Used the ZIP shortcut and looked at **234 houses**.

## The fix
Added a shortcut for ZIP + price together:
CREATE INDEX idx_zip_price ON rets_property (L_Zip, L_SystemPrice);

## After
Used the new shortcut and looked at **152 houses**.

## Result
About 35% less work for MySQL.