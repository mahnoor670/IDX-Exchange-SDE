// Makes sure L_Photos is always a clean list of photo links, even when the data is empty or broken.
// WHY: L_Photos comes from the database as text, not a real list, and some rows
// are null, empty, or broken JSON. If we used it as-is, one bad house could crash the whole page.

export function getPhotos(photodata) {
  // if the photo box is empty, return an empty list
  // WHY: lots of houses have no photos, and an empty list is easy to handle 
  if (photodata === null || photodata === undefined || photodata === "") {
    return [];
  }

  let list = photodata;

  // if photodata is text, try to turn it into a real list
  // WHY: MySQL sends it back as text like '["https://...", "https://..."]'
  // try/catch because some rows have broken JSON and JSON.parse throws an error on those
  if (typeof photodata === "string") {
    try {
      list = JSON.parse(photodata);
    } catch {
      return [];
    }
  }

  // if it still isn't a list, give up safely
  // WHY: valid JSON isn't always a list and .map would break on those
  if (!Array.isArray(list)) {
    return [];
  }

  // only keep items that are actual photo links 
  // WHY: some lists have empty strings or nulls inside, which would show up as broken images
  const photos = [];
  for (const item of list) {
    if (typeof item === "string" && item.trim() !== "") {
      photos.push(item);
    }
  }

  return photos;
}

// Shortcut that gets just the first photo
// WHY: returns null instead of undefined when there are no photos, so the check is clear
export function getFirstPhoto(raw) {
  const photos = getPhotos(raw);
  if (photos.length > 0) {
    return photos[0];
  }
  return null;
}