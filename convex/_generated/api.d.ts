/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as activity from "../activity.js";
import type * as auth from "../auth.js";
import type * as crons from "../crons.js";
import type * as dashboard from "../dashboard.js";
import type * as deleted from "../deleted.js";
import type * as devices from "../devices.js";
import type * as importSkins from "../importSkins.js";
import type * as inbox from "../inbox.js";
import type * as lib_activity from "../lib/activity.js";
import type * as lib_authUsers from "../lib/authUsers.js";
import type * as lib_authors from "../lib/authors.js";
import type * as lib_autoProfile from "../lib/autoProfile.js";
import type * as lib_counters from "../lib/counters.js";
import type * as lib_descriptions from "../lib/descriptions.js";
import type * as lib_deviceMatch from "../lib/deviceMatch.js";
import type * as lib_devices from "../lib/devices.js";
import type * as lib_functions from "../lib/functions.js";
import type * as lib_insertSkin from "../lib/insertSkin.js";
import type * as lib_intensity from "../lib/intensity.js";
import type * as lib_links from "../lib/links.js";
import type * as lib_live from "../lib/live.js";
import type * as lib_names from "../lib/names.js";
import type * as lib_order from "../lib/order.js";
import type * as lib_otd from "../lib/otd.js";
import type * as lib_playerPage from "../lib/playerPage.js";
import type * as lib_playerSkins from "../lib/playerSkins.js";
import type * as lib_players from "../lib/players.js";
import type * as lib_previews from "../lib/previews.js";
import type * as lib_relations from "../lib/relations.js";
import type * as lib_reports from "../lib/reports.js";
import type * as lib_roadmap from "../lib/roadmap.js";
import type * as lib_roadmapOps from "../lib/roadmapOps.js";
import type * as lib_roles from "../lib/roles.js";
import type * as lib_sessions from "../lib/sessions.js";
import type * as lib_setup from "../lib/setup.js";
import type * as lib_setupLinks from "../lib/setupLinks.js";
import type * as lib_skinRequests from "../lib/skinRequests.js";
import type * as lib_sources from "../lib/sources.js";
import type * as lib_themes from "../lib/themes.js";
import type * as lib_time from "../lib/time.js";
import type * as lib_translations from "../lib/translations.js";
import type * as lib_translator from "../lib/translator.js";
import type * as lib_usernames from "../lib/usernames.js";
import type * as migrations from "../migrations.js";
import type * as players from "../players.js";
import type * as reports from "../reports.js";
import type * as roadmap from "../roadmap.js";
import type * as roadmapCli from "../roadmapCli.js";
import type * as roles from "../roles.js";
import type * as sessions from "../sessions.js";
import type * as setupLinks from "../setupLinks.js";
import type * as siteSettings from "../siteSettings.js";
import type * as skinRequests from "../skinRequests.js";
import type * as skins from "../skins.js";
import type * as themes from "../themes.js";
import type * as translations from "../translations.js";
import type * as validators from "../validators.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  activity: typeof activity;
  auth: typeof auth;
  crons: typeof crons;
  dashboard: typeof dashboard;
  deleted: typeof deleted;
  devices: typeof devices;
  importSkins: typeof importSkins;
  inbox: typeof inbox;
  "lib/activity": typeof lib_activity;
  "lib/authUsers": typeof lib_authUsers;
  "lib/authors": typeof lib_authors;
  "lib/autoProfile": typeof lib_autoProfile;
  "lib/counters": typeof lib_counters;
  "lib/descriptions": typeof lib_descriptions;
  "lib/deviceMatch": typeof lib_deviceMatch;
  "lib/devices": typeof lib_devices;
  "lib/functions": typeof lib_functions;
  "lib/insertSkin": typeof lib_insertSkin;
  "lib/intensity": typeof lib_intensity;
  "lib/links": typeof lib_links;
  "lib/live": typeof lib_live;
  "lib/names": typeof lib_names;
  "lib/order": typeof lib_order;
  "lib/otd": typeof lib_otd;
  "lib/playerPage": typeof lib_playerPage;
  "lib/playerSkins": typeof lib_playerSkins;
  "lib/players": typeof lib_players;
  "lib/previews": typeof lib_previews;
  "lib/relations": typeof lib_relations;
  "lib/reports": typeof lib_reports;
  "lib/roadmap": typeof lib_roadmap;
  "lib/roadmapOps": typeof lib_roadmapOps;
  "lib/roles": typeof lib_roles;
  "lib/sessions": typeof lib_sessions;
  "lib/setup": typeof lib_setup;
  "lib/setupLinks": typeof lib_setupLinks;
  "lib/skinRequests": typeof lib_skinRequests;
  "lib/sources": typeof lib_sources;
  "lib/themes": typeof lib_themes;
  "lib/time": typeof lib_time;
  "lib/translations": typeof lib_translations;
  "lib/translator": typeof lib_translator;
  "lib/usernames": typeof lib_usernames;
  migrations: typeof migrations;
  players: typeof players;
  reports: typeof reports;
  roadmap: typeof roadmap;
  roadmapCli: typeof roadmapCli;
  roles: typeof roles;
  sessions: typeof sessions;
  setupLinks: typeof setupLinks;
  siteSettings: typeof siteSettings;
  skinRequests: typeof skinRequests;
  skins: typeof skins;
  themes: typeof themes;
  translations: typeof translations;
  validators: typeof validators;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
