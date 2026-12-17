# Device colors

Mice and keyboards in the catalog can list the colors they come in, each with its own photo.
Players pick theirs on the Setup tab, and their card shows that color's photo.

## Catalog

- `deviceFields.colors`: optional list of `{ name, image_url? }`, only for mice and keyboards.
  Saving a device of another type drops the list.
- The device's own `image_url` stays the main photo. A color without a photo uses it.
- Names are what players see in the select ("Black", "White", "Red"). Required, at most 30
  characters, unique per device (case and spacing aside), at most 12 colors.
- Dashboard device editor: a Colors section under the main image, one row per color (name +
  photo, same upload and background removal as the main image), add and remove buttons. Only the
  main image takes a file dropped anywhere on the page.
- Photos that a save drops (a removed color, a replaced photo) are deleted from UploadThing, like
  the main image. Deleting a device for good deletes all of its photos.

## Player setup

- `color`: optional free text on the mouse and keyboard cards.
- Editor: linked to a device with 2 or more colors → a select of its color names. Otherwise
  (unlinked, or 0 or 1 colors) → a free-text Color field, so the Owner can see the typed color when
  linking it later.
- A stored color that the linked device doesn't list (removed from the catalog, or the player
  linked another device) is ignored: not shown on the card, the photo is the main one, and the
  select shows nothing picked. It stays stored.
- Card: the caption reads "Mouse · Black"; the photo is the picked color's photo when it has one.
  The dashboard's setup preview shows the same.

## Not in this

- Colors for tablets and monitors.
- Showing the typed color in the dashboard's link groups.
