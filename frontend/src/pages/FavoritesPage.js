import { Link } from "react-router-dom";
import PropertyCard from "../components/PropertyCard";

// WEEK 9: the Favorites page
// Shows only the houses you saved with the heart button.
// Unsaving a house here makes it disappear right away.

// favorites comes from App.js (the useFavorites hook)
function FavoritesPage({ favorites }) {

  // if statement that checks if nothing is saved yet
  // if so, show a message instead of an empty grid
  let content = (
    <p className="status-message">
      You haven't saved any houses yet. Click the heart on a house to save it.
    </p>
  );

  if (favorites.count > 0) {
    content = (
      <div className="listings-grid">
        {favorites.favorites.map((p) => (
          <PropertyCard
            key={p.L_ListingID}
            property={p}
            isFavorite={true}
            onToggleFavorite={() => favorites.toggleFavorite(p)}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="listings-page">
      <Link to="/" className="detail-back">Back to listings</Link>
      <h1>My Favorites ({favorites.count})</h1>
      {content}
    </div>
  );
}

export default FavoritesPage;