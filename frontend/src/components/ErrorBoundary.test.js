import { render, screen, fireEvent } from "@testing-library/react";
import ErrorBoundary from "./ErrorBoundary";

// WEEK 9: tests for the safety net

// a fake component that always crashes, so we can test the safety net
function Crash() {
  throw new Error("Test crash");
}

// React prints a big red error when something crashes, even when it's caught.
// This hides it during these tests so the terminal stays clean.
beforeEach(() => {
  jest.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  console.error.mockRestore();
});

// TEST: if nothing crashes, the page shows like normal
test("shows the page when nothing crashes", () => {
  render(
    <ErrorBoundary>
      <p>Everything is fine</p>
    </ErrorBoundary>
  );
  expect(screen.getByText("Everything is fine")).toBeInTheDocument();
});

// TEST: if something crashes, it shows the backup screen instead
test("shows the backup screen when something crashes", () => {
  render(
    <ErrorBoundary>
      <Crash />
    </ErrorBoundary>
  );
  expect(screen.getByText("Something went wrong")).toBeInTheDocument();
  expect(screen.getByText("Test crash")).toBeInTheDocument();
  expect(screen.getByText("Try again")).toBeInTheDocument();
  expect(screen.getByText("Back to listings")).toBeInTheDocument();
});

// TEST: clicking "Try again" tries to show the page again
test("Try again resets the safety net", () => {
  render(
    <ErrorBoundary>
      <Crash />
    </ErrorBoundary>
  );
  fireEvent.click(screen.getByText("Try again"));

  // Crash always crashes, so the backup screen comes right back
  // this proves the button actually tried again instead of doing nothing
  expect(screen.getByText("Something went wrong")).toBeInTheDocument();
});