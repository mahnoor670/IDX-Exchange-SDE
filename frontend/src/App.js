import "./App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import ListingsPage from "./pages/ListingsPage";
import PropertyDetailPage from "./pages/PropertyDetailPage";
import FavoritesPage from "./pages/FavoritesPage";
import ErrorBoundary from "./components/ErrorBoundary";
import useFavorites from "./hooks/useFavorites";

// WEEK 8: the app has pages
// WEEK 9: "/favorites" shows only the houses you saved
// WEEK 9: ErrorBoundary wraps every page, so a crash shows a backup screen
function App() {
  // WEEK 9: called once here so every page shares the same saved list
  const favorites = useFavorites();

  return (
    <BrowserRouter>
      <div className="App">
        <ErrorBoundary>
          <Routes>
            <Route path="/" element={<ListingsPage favorites={favorites} />} />
            <Route path="/property/:id" element={<PropertyDetailPage />} />
            <Route path="/favorites" element={<FavoritesPage favorites={favorites} />} />
          </Routes>
        </ErrorBoundary>
      </div>
    </BrowserRouter>
  );
}

export default App;