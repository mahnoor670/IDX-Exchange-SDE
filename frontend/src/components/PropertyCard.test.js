import { render, screen, fireEvent } from "@testing-library/react";
import PropertyCard from "./PropertyCard";

// WEEK 11: tests for one house card

// We swap React Router for a fake one in these tests.
// mockNavigate remembers which page the card tried to go to.
const mockNavigate = jest.fn();
jest.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
}));

//fake house to show in the card
const house = {
  L_ListingID: "555",
  L_Address: "4500 Ocean Blvd",
  L_City: "Santa Monica",
  L_State: "CA",
  L_SystemPrice: 1250000,
  L_Keyword2: 4,
  LM_Dec_3: 3,
  LM_Int2_3: 2200,
  L_Photos: "[]",
};

beforeEach(() => {
  mockNavigate.mockClear();
});

// TEST: the card shows the house's info
test("shows the price, address, location, and stats", () => {
  render(<PropertyCard property={house} />);

  expect(screen.getByText("$1,250,000")).toBeInTheDocument();
  expect(screen.getByText("4500 Ocean Blvd")).toBeInTheDocument();
  expect(screen.getByText("Santa Monica, CA")).toBeInTheDocument();
  expect(screen.getByText("4 beds | 3 baths | 2,200 sqft")).toBeInTheDocument();
});

// TEST: missing info doesn't show "null" anywhere
test("handles missing price, beds, and baths", () => {
  const emptyHouse = { L_ListingID: "666", L_Address: "12 Pine Rd" };
  render(<PropertyCard property={emptyHouse} />);

  expect(screen.getByText("Price not listed")).toBeInTheDocument();
  expect(screen.queryByText(/null/)).not.toBeInTheDocument();
});

// TEST: clicking the card opens that house's page
test("clicking the card goes to the detail page", () => {
  render(<PropertyCard property={house} />);

  fireEvent.click(screen.getByText("4500 Ocean Blvd"));

  expect(mockNavigate).toHaveBeenCalledWith("/property/555");
});

// TEST: clicking the heart saves the house and does NOT open the page
test("clicking the heart calls onToggleFavorite without navigating", () => {
  const onToggleFavorite = jest.fn();
  render(<PropertyCard property={house} onToggleFavorite={onToggleFavorite} />);

  fireEvent.click(screen.getByText("\u2661"));

  expect(onToggleFavorite).toHaveBeenCalledTimes(1);
  expect(mockNavigate).not.toHaveBeenCalled();
});

// TEST: a saved house shows a filled red heart
test("shows a filled heart when the house is a favorite", () => {
  render(<PropertyCard property={house} isFavorite={true} onToggleFavorite={jest.fn()} />);

  expect(screen.getByText("\u2665")).toHaveClass("favorite-btn-active");
});

// TEST: no heart shows up if the page doesn't give a way to save
test("hides the heart when onToggleFavorite is not given", () => {
  render(<PropertyCard property={house} />);

  expect(screen.queryByText("\u2661")).not.toBeInTheDocument();
});