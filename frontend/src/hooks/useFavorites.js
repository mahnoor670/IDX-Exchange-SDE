import { useState, useEffect } from "react";

// WEEK 9: favorites
// A custom hook that remembers which houses you saved.
// It keeps them in localStorage so they're still there after a refresh

// the name of the storage box in the browser
const STORAGE_KEY = "favorites";


// Function loadFavorites
// Gets the saved houses out of localStorage when the app starts
// If there's nothing saved or data is broken, it starts with  empty list
function loadFavorites() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    // if statement that checks if nothing was saved yet
    if (!saved) {
      return [];
    }

    const list = JSON.parse(saved);

    // if statement that checks if what we saved isn't a list
    if (!Array.isArray(list)) {
      return [];
    }
    return list;
  } catch {
    return [];
  }
}


// Function useFavorites
// The custom hook. Gives back the saved houses and functions to change them
function useFavorites() {
  // the list of saved houses, starts with whatever was in localStorage
  const [favorites, setFavorites] = useState(loadFavorites);

  // every time the list changes, save it to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      // if saving fails = app still works
    }
  }, [favorites]);

  // checks if a house is already saved, using its listing ID
  function isFavorite(id) {
    return favorites.some((p) => p.L_ListingID === id);
  }

  // saves the house if it's not saved, or unsaves it if it is
  function toggleFavorite(property) {
    // if statement that checks if this house is already saved, if it is = take it out of list
    if (isFavorite(property.L_ListingID)) {
      setFavorites(favorites.filter((p) => p.L_ListingID !== property.L_ListingID));
      return;
    }

    // if not, add it to the list
    setFavorites([...favorites, property]);
  }

  return {
    favorites,
    isFavorite,
    toggleFavorite,
    count: favorites.length,
  };
}

export default useFavorites;