import PropTypes from "prop-types";
import { useNavigate } from "react-router-dom";
import PropertyImageCarousel from "./PropertyImageCarousel";


// WEEK 5 + 8 + 9 + 10
// Makes one house card for the listings page.
// Shows the photo, price, address, city, and beds/baths/sqft,
// and skips anything that's missing so nothing breaks.
// WEEK 8: clicking the card opens that house's own page,
// and the photo part has arrows to flip through all the photos.
// WEEK 9: a heart button saves the house to your favorites.
// WEEK 10: PropTypes at the bottom list what info this card expects.


// returns true if a value is actually there (not null, undefined, or empty)
function hasValue(value) {
  return value !== null && value !== undefined && value !== "";
}


// Makes the price look nice with a $ and commas.
// If there's no real price, shows "Price not listed" instead.
function formatPrice(price) {
  const num = Number(price);
  if (!hasValue(price) || isNaN(num) || num <= 0) {
    return "Price not listed";
  }
  return "$" + num.toLocaleString("en-US");
}


// Adds an "s" to the word if the number isn't 1 (so "1 bed" but "4 beds")
function pluralize(count, word) {
  if (count === 1) {
    return count + " " + word;
  }
  return count + " " + word + "s";
}


// One house card that shows the photos, price, address, city, and stats
// WEEK 9: isFavorite = if this house is saved
//         onToggleFavorite = what to call when the heart is clicked
function PropertyCard({ property, isFavorite = false, onToggleFavorite }) {

  // WEEK 8: lets this card send you to a different page
  const navigate = useNavigate();

  // WEEK 8: when the card is clicked, go to this house's page
  function handleClick() {
    navigate("/property/" + property.L_ListingID);
  }

  // WEEK 9: when the heart is clicked, save or unsave the house
  function handleHeartClick(event) {
    // stops the click here so it doesn't also open the house's page
    event.stopPropagation();
    onToggleFavorite();
  }

  // Builds the city and state line, skipping anything missing
  let location = "";
  if (hasValue(property.L_City)) {
    location = property.L_City;
  }
  if (hasValue(property.L_State)) {
    if (location !== "") {
      location = location + ", ";
    }
    location = location + property.L_State;
  }

  // Builds the beds, baths, and sqft line, never prints "null beds" or missing info
  const stats = [];
  if (hasValue(property.L_Keyword2)) {
    stats.push(pluralize(Number(property.L_Keyword2), "bed"));
  }
  if (hasValue(property.LM_Dec_3)) {
    stats.push(pluralize(Number(property.LM_Dec_3), "bath"));
  }
  if (hasValue(property.LM_Int2_3)) {
    stats.push(Number(property.LM_Int2_3).toLocaleString("en-US") + " sqft");
  }

  // WEEK 9: picks a filled or empty heart
  // if statement that checks if the house is saved
  let heart = "\u2661"; // empty heart
  let heartClass = "favorite-btn";
  if (isFavorite) {
    heart = "\u2665"; // filled heart
    heartClass = "favorite-btn favorite-btn-active";
  }

  // WEEK 9: only show the heart if the page gave us a way to save
  let heartButton = null;
  if (onToggleFavorite) {
    heartButton = (
      <button className={heartClass} onClick={handleHeartClick}>
        {heart}
      </button>
    );
  }

  return (
    <div className="property-card" onClick={handleClick}>
      {/* WEEK 9: the heart in the top left corner */}
      {heartButton}

      {/* WEEK 8: photos with arrows */}
      <PropertyImageCarousel photos={property.L_Photos} address={property.L_Address} />

      <div className="property-card-info">
        <p className="property-card-price">{formatPrice(property.L_SystemPrice)}</p>
        <p className="property-card-address">{property.L_Address}</p>
        {location !== "" && <p className="property-card-location">{location}</p>}
        {stats.length > 0 && (
          <p className="property-card-stats">{stats.join(" | ")}</p>
        )}
      </div>
    </div>
  );
}


// WEEK 10: PropTypes
// Lists what info this card expects and what kind each one is.
// If a page sends the wrong kind (like text instead of a function),
// React shows a warning in the console so the mistake is easy to find.
PropertyCard.propTypes = {
  // the house itself, it has to be there
  property: PropTypes.shape({
    // the ID can come back as a number or text
    L_ListingID: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
    L_Address: PropTypes.string,
    L_City: PropTypes.string,
    L_State: PropTypes.string,
    L_SystemPrice: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    L_Keyword2: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    LM_Dec_3: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    LM_Int2_3: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    L_Photos: PropTypes.oneOfType([PropTypes.string, PropTypes.array]),
  }).isRequired,

  // true or false, if the house is saved (starts as false)
  isFavorite: PropTypes.bool,

  // the function to call when the heart is clicked (optional)
  onToggleFavorite: PropTypes.func,
};

export default PropertyCard;