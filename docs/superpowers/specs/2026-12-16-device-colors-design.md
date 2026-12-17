# Device colors

Mice and keyboards in the catalog can list the colors they come in, each with its own photo.
Players pick theirs on the Setup tab, and their card shows that color's photo.

## Catalog

- `deviceFields.colors`: optional list of `{ name, image_url? }`, only for mice and keyboards.
  Saving a device of another type drops the list.
- The first color is the default: its photo is also the device's `image_url`, which every other
  page reads. A color without a photo shows the default photo.
- Names are what players see in the select ("Black", "White", "Red"). Required once there are two
  or more colors (a lone photo needs none), at most 30 characters, unique per device (case and
  spacing aside), at most 12 colors.
- Dashboard device editor, mice and keyboards: one Colors section, no separate main image. A row
  of tiles (photo and name, a star on the default) and an "Add color" tile; below them, the
  selected color's name, Make default, Remove color, and its photo with the same upload and
  background removal as before. Tablets and monitors keep the single Image field.
- A save uploads every new photo in one batch. Photos it drops (a removed color, a replaced
  photo) are deleted from UploadThing; deleting a device for good deletes all of its photos.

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
