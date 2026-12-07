SET SESSION sql_mode = ''; 
CREATE INDEX idx_price ON rets_property (L_SystemPrice);
CREATE INDEX idx_beds ON rets_property (L_Keyword2);
CREATE INDEX idx_baths ON rets_property (LM_Dec_3);
CREATE INDEX idx_city_lower ON rets_property ((LOWER(TRIM(L_City))));
-- WEEK 9: makes searches faster when someone filters by ZIP and price at the same time
CREATE INDEX idx_zip_price ON rets_property (L_Zip, L_SystemPrice);