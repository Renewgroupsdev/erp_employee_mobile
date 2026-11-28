# Multi-role architecture

How the app decides what a logged-in user sees, and how to add a role.

## Flow

```
login / restored session
  -> sessionUser (role_name)                      features/login/model/sessionUser.ts
  -> resolveRole(user)                            core/auth/roles.ts
  -> resolvePermissions(user)                     core/permissions/permissionService.ts
  -> resolveNavConfig(user, serverNavConfig?)     navigation/dynamic/resolveNavConfig.ts
  -> NavConfigService.set(...)  -> MainTabNavigator (tabs)
  -> Home tab -> DashboardHostScreen -> getDashboard(config.dashboard)
  -> DashboardScreen(config) -> DashboardViewModel -> DashboardRenderer -> widgets
```

* Login and Splash (session restore) both go through `NavPlan` -> `resolveNavConfig`.
* The role comes only from the user's `role_name` (then `role`). Never from `emp_code`.
* **Unknown or missing role = fail closed:** a single "Access restricted" tab. It never
  falls back to another role's navigation.

## Navigation config precedence (resolveNavConfig)

1. Unknown / missing role -> restricted config. A server `navConfig` is ignored.
2. Known role -> `ROLE_NAV_CONFIGS[role]` is the base.
3. A server `navConfig` (login response, or the one saved on the device) may only narrow or
   reorder tabs. Its tabs are used when valid and permitted. It cannot add a tab the role may
   not open and cannot change the dashboard.
4. Tabs the user lacks permission for are removed (`SCREEN_REQUIREMENTS` + the tab's `requires`).
5. Nothing left -> restricted config.
6. Everything passes through `sanitizeNavConfig`.

## Permissions

* Keys: `core/permissions/permissions.ts` (`"<area>.<action>"`).
* **Role table `ROLE_PERMISSIONS` is PROVISIONAL UI configuration.** The backend sends no
  permissions list today. When it does, call `PermissionService.setBackendPermissions(list)`
  after login; the list replaces the table. Unknown strings are ignored.
* Check in code: `can()`, `canAll()`, `useCan()`, `useCanAll()`, `<Can>`.
* Client checks only hide UI. **The backend must authorize every request.**
* Stack routes are protected in `navigation/screens.ts` with `withPermissions(Screen, [...])`.
  Tabs are protected by `SCREEN_REQUIREMENTS` in `navigation/dynamic/screenRegistry.ts`.

## Dashboard engine

* `DashboardScreen` + `useDashboardViewModel` serve every role.
* A `DashboardConfig` (`features/dashboard/configs/`) lists widgets: `type`, `placement`
  (`header | fixed | scroll | overlay`), `requires`, and `source` for data widgets.
* `WIDGET_REGISTRY` (typed) maps widget type -> component. Adding a type to
  `DashboardWidgetConfig` without a component fails the TypeScript build.
* Data: a widget names a source key; `registry/dataSources.ts` says how it loads (this is where
  the endpoint is chosen). State lives in `model/sourceStore.ts`. Sources reload every time the
  dashboard gets focus, and are cleared on login / logout.
* A role that genuinely needs a different screen can register a custom screen in
  `CUSTOM_DASHBOARDS` (`registry/dashboardRegistry.ts`) instead.

## Reusable dashboard UI (`src/shared/ui`)

Build new dashboard cards from these, so every role's dashboard looks the same and follows the theme
(light + dark):

| Piece | Use |
|---|---|
| `KpiCard` + `useGridColumns()` | Compact KPI cards in a wrapping row: 2 per row on phones, 3 on tablets |
| `StatCard` | Icon badge + label + value + caption, two per row |
| `SurfaceCard` | The standard card shell (border, shadow, corners) for charts, lists, summaries |
| `SectionCard` | `SurfaceCard` + the standard section header (icon badge, title, subtitle, right slot) |
| `MetricTile` | Small metric inside a section: icon + LABEL, value, caption, extra content (bars), two per row |
| `HeroStatCard` | The one highlighted number of a section (gradient) |
| `Pill`, `LinkPill`, `SectionLabel`, `DateBadge` | Status label, "View details →" button, "RUNNING LOW 2 ───" group label, calendar badge |
| `SectionLabel` with `collapsible` + `useSessionToggle(key, defaultOpen)` | Dropdown arrow that shows / hides the content below it; the choice is remembered while the app runs (not saved to the device) |
| `ProgressBar`, `SplitBar`, `SegmentedBar`, `RingGauge` | Bars and gauges |
| `getTint(colors, tint)`, `cardShadow` | Theme accent colors (`primary`, `blue`, `orange`, `purple`, `green`, `pink`) and shadow |

Rule: a new card is a few lines of config on top of one of these, not a new stylesheet.
Mobile rules: wrap rows (`flexWrap`) so tiles drop to a new line, `numberOfLines` on text, touch targets
of 34px or more (`LinkPill`), and switch a side-by-side layout to stacked on narrow screens
(under 340dp, see `CallCenterWidget`). Shadows go through `cardShadow` (Android elevation, iOS shadow).

### Optional sections (hide when the data is missing)

A widget returns `null` when its data is absent, so the section simply is not there:
`CALL_CENTER` needs `stats.callCenter`; `STOCK_ALERTS` needs `stats.stockAlerts` and each of its
parts (value card, Low stock / Expiring tiles, Running low and Expiring soon lists) shows only when sent.
Until the backend sends these fields, sample data fills them (`USE_SAMPLE_DASHBOARD_DATA` in
`branchManager/model/sampleData.ts`).

## Quick button in the bottom bar

The bottom bar is **Home, Quick, Attendance, Profile**. Quick (bolt icon) is not a screen: tapping it
opens the role's quick actions on a curve above the bar. The icons appear one after another and sweep
**clockwise** along the curve to their places; a tap on an icon runs it (X, backdrop or Android back closes).

* The actions are loaded from the role's own **dashboard Quick actions** (`getDashboardQuickActions`,
  `features/dashboard/registry/dashboardRegistry.ts`), so the dashboard and the button show the same shortcuts
  and there is only one list to maintain (`QUICK_ACTIONS` widget in the dashboard config, fed by the catalog in
  `registry/quickActions.ts`). The tiles and the button run them with the same `runQuickAction`.
* Role based: every action is hidden when the user lacks its permission. No visible actions, or only one tab =
  no Quick button.
* The curve holds up to `MAX_FAN_ITEMS` (6): the first six visible actions of the dashboard list. Put the most
  important actions first in the dashboard list.
* The curve is centered on the screen and shrinks on narrow phones (`navigation/components/quickFanLayout.ts`).
  It opens in a transparent `Modal`, because a view that sticks out of the tab bar does not get touches on
  Android / iOS.

## Add a new role

Needs from the business / backend first: the exact `role_name` string, the tabs and screens
the role may open, and its dashboard endpoint (if the data differs).

1. `core/auth/roles.ts`: add to `KNOWN_ROLES` with the **normalized** role name
   (lower case, letters and digits only: "Front Desk" -> `frontdesk`).
2. `core/permissions/rolePermissions.ts`: add the role's permissions (new keys go in `permissions.ts`).
3. `navigation/dynamic/navConfigPresets.ts`: add `ROLE_NAV_CONFIGS[role]` (tabs + dashboard id).
4. `features/dashboard/configs/<role>Dashboard.ts`: write a `DashboardConfig`, reusing existing widgets.
5. `features/dashboard/registry/dashboardRegistry.ts`: register it in `DASHBOARD_CONFIGS` and `ROLE_DASHBOARDS`.
6. If the data differs: add a service function and a `DASHBOARD_SOURCES` entry, then use its key as `source`.
   Do not reuse `branch-manager/dashboard` for another role unless the backend scopes it by role.
7. New widget type needed: see "Dashboard engine" above.
8. Add a case to `__tests__/roleNavigation.test.ts`.

TypeScript enforces steps 1-3 (`Record<KnownRole, ...>`): adding a role to `KNOWN_ROLES`
alone will not compile until the permission table and nav config exist.

## Known gaps (not changed on purpose)

* Attendance stays local-only. Notifications and approvals still use mock data.
* 401 handling is unchanged: no refresh endpoint is confirmed.
* Branch Manager ID card / edit-contact sheets and the license alert have no entry point in the UI
  (this was already true before the refactor).
