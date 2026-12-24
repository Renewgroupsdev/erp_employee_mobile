# Employee App · Complete API Guide

Base URL `https://crm.renewhairandskincare.com/api/employee/`

**Every endpoint except `auth/*` lives under the role id:** `GET {base}/{role_id}/dashboard`, `GET {base}/{role_id}/leads`.
The app adds the prefix itself from `role_id` (login response) and also sends `Authorization: Bearer <token>` and `X-Role-Id: <role_id>`. The server must confirm that the token's user holds that role (else **403**).

This one file holds everything: standard shapes, screens, every endpoint with request and response, role differences, permissions, data model and status. Generated from `tools/api-docs/contract.js` with `npm run docs:api`; do not edit by hand.

- Endpoints: **78** · Screens: **30** · Roles: **5** · Entities: **27**
- **Backend status:** the backend is outside this repository. This is the contract the app is ready to call. Login, Profile, Attendance, Leads and Follow-ups already call the server on their current paths; all other modules show mock data until their service in `src/features/*/service` has `USE_MOCK = false`.
- **Scope rules** (`branch`, `own`, `assigned`) are a proposal built from which role sees which screen. Confirm them with the business owner; the backend must enforce them.

## Contents

- A. Standard shapes (used by every screen)
- B. Screen index
- C. Endpoints by module
- D. Role guide (menu, screens, widgets, endpoints per role)
- E. Permission keys and matrix
- F. Data model
- G. Build order, status and verification

---

## A. Standard shapes used by every screen

### A1. Envelope
```json
{ "success": true, "code": "OK", "message": "…", "data": {}, "meta": {}, "errors": null }
```

### A2. List response `data` (all list screens)
```json
{
  "items": [ { "id": "1", "…": "…", "actions": ["view", "delete"] } ],
  "stats":   [ { "key": "total", "label": "Total", "value": 37, "icon": "target", "tone": "blue", "filled": true } ],
  "filters": [ { "key": "status", "label": "Status", "type": "select", "icon": "filter", "value": "all",
                 "options": [ { "value": "all", "label": "All status" }, { "value": "active", "label": "Active", "count": 12 } ] } ],
  "tabs":    [ { "key": "leave", "label": "Leave", "count": 4 } ],
  "capabilities": { "create": false, "edit": false, "delete": true, "export": false }
}
```
`meta.pagination` = `{ "page": 1, "per_page": 20, "total": 37, "total_pages": 2, "has_more": true }`.
Query on every list: `page, per_page, search, sort, order` plus one `<filter key>=<value>` per filter. `all` or empty means no filter.
`items[].actions` and `capabilities` depend on the **role**: the app only shows the buttons listed there.

### A3. Mutations
| Action | Response `data` | `code` |
|---|---|---|
| create | `{ "item": {...} }` | `CREATED` (HTTP 201) |
| update | `{ "item": {...} }` | `UPDATED` |
| delete | `{ "id": "12", "deleted": true }` | `DELETED` |
| row action (approve, reject, release...) | `{ "item": {...} }` with the new `actions` | `OK` |

### A4. Errors
| HTTP | `code` | When |
|---|---|---|
| 401 | `UNAUTHENTICATED` | token missing / expired (app returns to Login) |
| 403 | `FORBIDDEN` | the role has no permission, or `X-Role-Id` is not a role of this user |
| 404 | `NOT_FOUND` | no such record, **or** it exists outside the user's scope (never reveal it) |
| 409 | `CONFLICT` | readable `message`, e.g. "This branch still has 2 employees." |
| 422 | `VALIDATION_ERROR` | `errors` = `{ "field": ["message"] }` |
| 500 | `SERVER_ERROR` | unexpected |

### A5. Form schema (create / edit screens)
`GET /{role_id}/<resource>/form?id=` returns `{ "fields": [Field], "values": {…} }` so labels, options and rules come from the server.
```json
{ "key": "status", "label": "Status", "type": "select", "required": true, "placeholder": "",
  "options": [ { "value": "new", "label": "New" } ], "validation": { "rules": ["required"] } }
```
`type`: text, textarea, number, email, phone, select, date, switch.

### A6. Role differences
Same endpoint, different answer by role: rows (scope), `actions`, `capabilities`, `filters` options, `stats` and hidden fields. Example `GET /{role_id}/branches`:

| Role | Rows | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | all records (company-wide) | ["view","delete"] | {"create":false,"edit":false,"delete":true,"export":false} | - |
| manager | only records of the user's own branch | ["view"] | {"create":false,"edit":false,"delete":false,"export":false} | monthly_sales |

### A7. Roles (built-in fallback only)
Used only when the server sends no `permissions` / `menu` / `dashboard` (see A9). The server may use any other role name.

| Role | Detected from the role text | Record scope |
|---|---|---|
| `admin` (Admin) | role text contains admin / owner / director / ceo / founder / super | Whole company (all branches and franchises) |
| `manager` (Branch Manager) | role text contains manager / branch head / head | Own branch only |
| `hr` (HR) | role text contains "hr" / human resource | All employees (HR data), no sales data |
| `telecaller` (Telecaller) | role text contains tele | Own assigned leads, follow-ups and calls |
| `staff` (Staff) | any other role (doctor, receptionist, ...) | Own record + own branch appointments and customers |

Any other role text falls back to `staff` (`src/features/dashboard/model/roles.ts`).

### A8. Backend checks on every call
1. Read user and role from the token and `X-Role-Id`; the `{role_id}` in the path must match the header (else 403).
2. Check the permission (section E). No permission → **403**.
3. Apply the scope to the query: `branch` = user's branch, `own` = user's own record, `assigned` = assigned to the user.
4. For `/{id}` load the record **with the scope filter**; not found → **404**. This stops opening another user's record by changing the id.
5. Remove the hidden fields of that role (section E).

### A9. Server-driven menu, permissions and dashboard (no fixed roles)
The app does **not** need to know a role. Whatever role comes from the API, the app shows what the response says. `auth/login` and `auth/bootstrap` send:

| Field | What the app does with it |
|---|---|
| `permissions` | Strings such as `leads.list`; `group.*` and `*` allowed. Every menu item, widget, quick action and button that names a `permission` is shown only if granted. |
| `menu` | The drawer. Each item: `key, label, icon, route?, endpoint?, permission?, children?`. `route` = a screen the app already has (`Leads`, `HRManagement`...); otherwise the generic module screen loads `endpoint`. |
| `dashboard.widgets` | The dashboard, in order: `{ key, type, placement, permission?, source?, settings? }`. Known types: APPROVAL_HUB, MY_DAY, KPI_STRIP, TEAM_ATTENDANCE, STOCK_ALERTS, CALL_CENTER, WALKIN_SUMMARY, LEAD_SOURCES, REVENUE_OVERVIEW, QUICK_ACTIONS, PROFILE_SUMMARY, SECTION_HEADER, APPROVALS_BANNER, BRANCH_INSIGHTS, BRANCH_SHEETS. Unknown types are skipped. KPI tiles come in `settings.items`. |
| `quick_actions` | The shortcuts of the Quick button: `{ key, label, icon, tint, route | tab, permission? }`. |
| `nav` | Bottom tabs (the existing `navConfig` is also accepted). |

Approvals: `approvals.approve` lets the user decide every type; `approvals.approve.leave` / `.bill` / `.product` limit it to one type. `hr.leave.approve` shows the HR queues, `hr.employees.list` opens HR Management from the team widget.

Saved with the session (restored after an app restart) and cleared on logout.

**Fallback:** only when the response has none of these (an older backend), the app uses its built-in menu and widgets for the 5 role groups of section A7. As soon as the server sends them, they replace the built-in ones.

The server still enforces every permission on every call (section A8). Hiding a menu item is not security.

---

## B. Screen index

| # | Screen (route) | Menu key | Roles | Endpoints |
|---|---|---|---|---|
| 1 | Splash (`Splash`) | n/a | all | none |
| 2 | Login (`Login`) | n/a | all | none |
| 3 | Dashboard (MainTabs) (`MainTabs`) | tab home | all | `GET dashboard`, `GET approvals`, `GET notifications`, `GET hr/attendance` |
| 4 | Profile (`Profile`) | tab profile | all | `GET profile`, `PUT profile` |
| 5 | Notifications (`Notifications`) | bell icon | all | `GET notifications`, `PATCH notifications/{id}/read`, `POST notifications/read-all` |
| 6 | Attendance History (`AttendanceHistory`) | tab attendance | all | `GET attendance/history` |
| 7 | Home - Mark attendance (`MainTabs (Home)`) | tab home | all | `GET attendance/today`, `POST attendance/check-in`, `POST attendance/check-out` |
| 8 | Approvals (`Approvals`) | dashboard approval hub | A M H | `GET approvals`, `POST approvals/{id}/approve`, `POST approvals/{id}/reject` |
| 9 | Leads (`Leads`) | leadManagement | A M T | `GET leads`, `GET leads/stats`, `GET leads/options`, `DELETE leads/{id}` |
| 10 | Add / Edit Lead (`AddLead`) | leadManagement | A M T | `POST leads`, `PUT leads/{id}`, `GET leads/options` |
| 11 | Follow-ups (`FollowUps`) | leadManagement | A M T | `GET follow-ups`, `GET follow-ups/stats` |
| 12 | Follow-up Detail (`FollowUpDetail`) | leadManagement | A M T | `GET follow-ups/{id}`, `POST follow-ups/{id}/notes` |
| 13 | Call Center (`CallCenter`) | teleCaller | A M T | `GET calls`, `GET calls/summary`, `GET calls/{id}/recording` |
| 14 | Appointments (`Appointments`) | appointment | A M S | `GET appointments`, `PUT appointments/{id}`, `DELETE appointments/{id}` |
| 15 | Add Appointment (`AddAppointment`) | appointment | A M S | `POST appointments` |
| 16 | Customers (`Customers`) | customerManagement | A M S | `GET customers`, `GET customers/{id}` |
| 17 | Add Treatment (`AddTreatment`) | customerManagement | A M S | `POST customers/{id}/treatments` |
| 18 | HR Management - Employees (`HRManagement (tab 1)`) | hrManagement | A H | `GET hr/employees` |
| 19 | HR Management - Attendance (`HRManagement (tab 2)`) | hrManagement | A H | `GET hr/attendance` |
| 20 | HR Management - Leave & Permission (`HRManagement (tab 3)`) | hrManagement | A H | `GET hr/leave-requests`, `POST hr/leave-requests/{id}/approve`, `POST hr/leave-requests/{id}/reject` |
| 21 | HR Management - Recruitment (`HRManagement (tab 4)`) | hrManagement | A H | `GET hr/manpower-requests`, `POST hr/manpower-requests`, `POST hr/manpower-requests/{id}/approve`, `POST hr/manpower-requests/{id}/reject`, `GET hr/vacancies`, `GET hr/candidates`, `PUT hr/candidates/{id}` |
| 22 | HR Management - Payroll (`HRManagement (tab 5)`) | hrManagement | A H | `GET hr/payroll`, `POST hr/payroll/process` |
| 23 | HR Management - Appraisals & Bonus (`HRManagement (tab 6)`) | hrManagement | A H | `GET hr/appraisals`, `POST hr/appraisals`, `POST hr/appraisals/{id}/approve`, `POST hr/appraisals/{id}/release`, `GET hr/bonuses`, `POST hr/bonuses`, `POST hr/bonuses/{id}/approve` |
| 24 | HR Management - Tasks & Tracking (`HRManagement (tab 7)`) | hrManagement | A H | `GET hr/employees/{id}/tasks` |
| 25 | Employee Detail (`EmployeeDetail`) | hrManagement | A H | `GET hr/employees/{id}`, `GET hr/employees/{id}/profile`, `GET hr/employees/{id}/attendance`, `GET hr/employees/{id}/payslips`, `GET hr/employees/{id}/leaves`, `GET hr/employees/{id}/appraisals`, `GET hr/employees/{id}/tasks` |
| 26 | Franchise (`Franchise`) | franchiseManagement | A | `GET franchises`, `DELETE franchises/{id}` |
| 27 | Franchise Detail (`FranchiseDetail`) | franchiseManagement | A | `GET franchises/{id}`, `DELETE franchises/{id}` |
| 28 | Branch (`Branch`) | branchManagement | A M | `GET branches`, `DELETE branches/{id}` |
| 29 | Branch Detail (`BranchDetail`) | branchManagement | A M | `GET branches/{id}`, `DELETE branches/{id}` |
| 30 | Module / Section pages (`Module, SectionDetail`) | n/a | all | none |

Roles: A Admin · M Branch Manager · H HR · T Telecaller · S Staff. Menu key = drawer module key (`modules.ts`), a bottom tab, or the entry point.

### Screen details
- **Splash**: Start-up, checks saved login.
- **Login**: Sign in with employee code. Actions: Login.
- **Dashboard (MainTabs)**: Role based widgets: approvals, KPIs, team, revenue, leads, calls, stock. Actions: Open approvals, Open notifications, Quick actions.
- **Profile**: My profile and editable contact details. Actions: View, Edit contact details.
- **Notifications**: Notification list. Actions: Open, Mark read, Mark all read.
- **Attendance History**: My login / check-in / logout events. Actions: View.
- **Home - Mark attendance**: Geofenced check in / out. Actions: Check in, Check out.
- **Approvals**: Approve / reject leave, bill, product requests. Actions: Approve, Reject.
- **Leads**: Lead list with filters and stats. Actions: Search, Filter, View, Edit, Delete.
- **Add / Edit Lead**: Create or edit a lead. Actions: Create, Update.
- **Follow-ups**: Follow-up queue. Actions: Search, Filter.
- **Follow-up Detail**: Lead details and call notes. Actions: Add note, Change state.
- **Call Center**: Calls list + overview. Actions: Filter, Play recording.
- **Appointments**: Appointment list by date / status. Actions: Filter, View, Cancel.
- **Add Appointment**: Book appointment. Actions: Create.
- **Customers**: Customer list + treatment progress. Actions: Search, Filter, View.
- **Add Treatment**: Start a treatment course and bill. Actions: Create.
- **HR Management - Employees**: Employee list. Actions: Search, Filter, Open detail.
- **HR Management - Attendance**: Team attendance by day. Actions: Pick day, Filter.
- **HR Management - Leave & Permission**: Leave requests. Actions: Approve, Reject.
- **HR Management - Recruitment**: Manpower requests, vacancies, candidates. Actions: Approve, Reject, Move stage.
- **HR Management - Payroll**: Monthly payroll run. Actions: Change month, Process.
- **HR Management - Appraisals & Bonus**: Appraisals and bonuses. Actions: Create, Approve, Release.
- **HR Management - Tasks & Tracking**: Placeholder tab in the app today.
- **Employee Detail**: Profile, salary, attendance, payslips, leave, appraisals, tasks of one employee. Actions: Switch tabs.
- **Franchise**: Franchise list (view / delete only). Actions: Search, View, Delete.
- **Franchise Detail**: One franchise. Actions: View, Delete.
- **Branch**: Branch list (view / delete only). Actions: Search, View, Delete (admin).
- **Branch Detail**: One branch. Actions: View, Delete (admin).
- **Module / Section pages**: Drawer module landing pages; stat chips come from the module list endpoints. Actions: Open.

---

## C. Endpoints by module

### C1. Auth

| Method | Path | Name | Permission | Roles (scope) |
|---|---|---|---|---|
| POST | `auth/login` | Login | - | public |
| POST | `auth/logout` | Logout | `auth.logout` | A (own), M (own), H (own), T (own), S (own) |
| GET | `auth/bootstrap` | Bootstrap (restore session) | `auth.bootstrap` | A (own), M (own), H (own), T (own), S (own) |
| POST | `auth/refresh` | Refresh token | - | public |

`{r}` = `{role_id}`. Roles: A Admin · M Manager · H HR · T Telecaller · S Staff.

#### C1.1 Login

`POST https://crm.renewhairandskincare.com/api/employee/auth/login`

- Screens: Login
- Permission: none · Roles: public
- Note: Role names do not matter to the app. It shows exactly what this response says: `permissions` (strings, `*` and `group.*` allowed), `menu` (drawer items), `dashboard.widgets` and `quick_actions`. A new role needs no app update. The app stores token + role_id and sends them as `Authorization: Bearer <token>` and `X-Role-Id: <role_id>` on every other call.

| Body field | Type | Required | Rules |
|---|---|---|---|
| `emp_code` | string | yes | required |
| `password` | string | yes | required |
| `device_name` | string | yes | required |
| `device_type` | string | yes | required |
| `latitude` | number | yes | required |
| `longitude` | number | yes | required |
| `server` | string | yes | required |

Request body:
```json
{
  "emp_code": "RNG-EMP-1010",
  "password": "********",
  "device_name": "Realme 9",
  "device_type": "android",
  "latitude": 9.9252,
  "longitude": 78.1198,
  "server": "mobile"
}
```

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOi...",
    "refresh_token": "def50200...",
    "role_id": 8,
    "role_name": "HR",
    "role_key": "hr",
    "roles": [
      {
        "id": 8,
        "role_name": "HR"
      }
    ],
    "user": {
      "id": 1,
      "emp_code": "RNG-EMP-1010",
      "name": "Thirumurugan",
      "role_name": "HR",
      "branch": {
        "id": 1,
        "name": "Renew Madurai"
      },
      "join_date": "2026-11-26"
    },
    "permissions": [
      "dashboard.view",
      "profile.view",
      "hr.employees.list",
      "hr.leave.approve",
      "approvals.approve.leave",
      "notifications.list"
    ],
    "menu": [
      {
        "key": "hrManagement",
        "label": "HR Management",
        "icon": "idCard",
        "route": "HRManagement",
        "permission": "hr.employees.list"
      },
      {
        "key": "reports",
        "label": "Reports",
        "icon": "chart",
        "endpoint": "reports",
        "permission": "reports.view",
        "children": [
          {
            "key": "salesReport",
            "label": "Sales report",
            "icon": "chart",
            "endpoint": "reports/sales"
          }
        ]
      }
    ],
    "dashboard": {
      "widgets": [
        {
          "key": "approvals",
          "type": "APPROVAL_HUB",
          "placement": "scroll",
          "permission": "approvals.approve"
        },
        {
          "key": "kpis",
          "type": "KPI_STRIP",
          "placement": "scroll",
          "settings": {
            "title": "HR numbers",
            "subtitle": "People and hiring",
            "items": [
              {
                "key": "staff",
                "label": "Staff",
                "value": "24",
                "caption": "Active",
                "tint": "blue",
                "icon": "users",
                "route": "HRManagement"
              }
            ]
          }
        },
        {
          "key": "team",
          "type": "TEAM_ATTENDANCE",
          "placement": "scroll",
          "permission": "hr.employees.list"
        }
      ]
    },
    "quick_actions": [
      {
        "key": "hr",
        "label": "HR desk",
        "icon": "idCard",
        "tint": "purple",
        "route": "HRManagement",
        "permission": "hr.employees.list"
      },
      {
        "key": "attendance",
        "label": "Attendance",
        "icon": "attendance",
        "tab": "attendance"
      }
    ],
    "nav": {
      "tabs": [
        {
          "key": "home",
          "label": "Home",
          "icon": "home"
        },
        {
          "key": "attendance",
          "label": "Attendance",
          "icon": "attendance"
        },
        {
          "key": "profile",
          "label": "Profile",
          "icon": "user"
        }
      ],
      "quick_button": true
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **422** `{"success":false,"code":"VALIDATION_ERROR","message":"Please fix the highlighted fields.","data":null,"errors":{"emp_code":["The employee code is required."]}}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

#### C1.2 Logout

`POST https://crm.renewhairandskincare.com/api/employee/auth/logout`

- Screens: Side menu - Logout
- Permission: `auth.logout` · Roles: A (own), M (own), H (own), T (own), S (own)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": null,
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"auth.logout"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

#### C1.3 Bootstrap (restore session)

`GET https://crm.renewhairandskincare.com/api/employee/auth/bootstrap`

- Screens: Splash
- Permission: `auth.bootstrap` · Roles: A (own), M (own), H (own), T (own), S (own)
- Note: Called at app start with the saved token + X-Role-Id. Same `user`, `permissions`, `menu`, `nav` objects as login, so the drawer and tabs always match the role. The app applies it silently at start (fresh permissions, menu, widgets and tabs) and keeps the saved copy if the call fails. `nav.tabs` may be plain keys (`["home","profile"]`) or objects `{key, screen, label, icon, permission}`; tabs the user lacks `permission` for, or whose `screen` the app does not have, are skipped (max 5). If the response has no `nav`, the app default tabs are used. 401 = expired token, the app goes to Login.

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "user": {
      "id": 1,
      "emp_code": "RNG-EMP-1010",
      "name": "Thirumurugan",
      "role_name": "HR",
      "branch": {
        "id": 1,
        "name": "Renew Madurai"
      }
    },
    "permissions": [
      "dashboard.view",
      "profile.view",
      "hr.employees.list",
      "hr.leave.approve",
      "approvals.approve.leave",
      "notifications.list"
    ],
    "menu": [
      {
        "key": "hrManagement",
        "label": "HR Management",
        "icon": "idCard",
        "route": "HRManagement",
        "permission": "hr.employees.list"
      },
      {
        "key": "reports",
        "label": "Reports",
        "icon": "chart",
        "endpoint": "reports",
        "permission": "reports.view",
        "children": [
          {
            "key": "salesReport",
            "label": "Sales report",
            "icon": "chart",
            "endpoint": "reports/sales"
          }
        ]
      }
    ],
    "dashboard": {
      "widgets": [
        {
          "key": "approvals",
          "type": "APPROVAL_HUB",
          "placement": "scroll",
          "permission": "approvals.approve"
        },
        {
          "key": "kpis",
          "type": "KPI_STRIP",
          "placement": "scroll",
          "settings": {
            "title": "HR numbers",
            "subtitle": "People and hiring",
            "items": [
              {
                "key": "staff",
                "label": "Staff",
                "value": "24",
                "caption": "Active",
                "tint": "blue",
                "icon": "users",
                "route": "HRManagement"
              }
            ]
          }
        },
        {
          "key": "team",
          "type": "TEAM_ATTENDANCE",
          "placement": "scroll",
          "permission": "hr.employees.list"
        }
      ]
    },
    "quick_actions": [
      {
        "key": "hr",
        "label": "HR desk",
        "icon": "idCard",
        "tint": "purple",
        "route": "HRManagement",
        "permission": "hr.employees.list"
      },
      {
        "key": "attendance",
        "label": "Attendance",
        "icon": "attendance",
        "tab": "attendance"
      }
    ],
    "nav": {
      "tabs": [
        {
          "key": "home",
          "label": "Home",
          "icon": "home"
        },
        {
          "key": "attendance",
          "label": "Attendance",
          "icon": "attendance"
        },
        {
          "key": "profile",
          "label": "Profile",
          "icon": "user"
        }
      ],
      "quick_button": true
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"auth.bootstrap"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

#### C1.4 Refresh token

`POST https://crm.renewhairandskincare.com/api/employee/auth/refresh`

- Screens: Any (silent)
- Permission: none · Roles: public

| Body field | Type | Required | Rules |
|---|---|---|---|
| `refresh_token` | string | yes | required |

Request body:
```json
{
  "refresh_token": "def50200..."
}
```

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "token": "eyJhbGciOi...",
    "refresh_token": "def50200..."
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **422** `{"success":false,"code":"VALIDATION_ERROR","message":"Please fix the highlighted fields.","data":null,"errors":{"emp_code":["The employee code is required."]}}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

---

### C2. Profile

| Method | Path | Name | Permission | Roles (scope) |
|---|---|---|---|---|
| GET | `/{r}/profile` | Get my profile | `profile.view` | A (own), M (own), H (own), T (own), S (own) |
| PUT | `/{r}/profile` | Update my profile | `profile.update` | A (own), M (own), H (own), T (own), S (own) |

`{r}` = `{role_id}`. Roles: A Admin · M Manager · H HR · T Telecaller · S Staff.

#### C2.1 Get my profile

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/profile`

- Screens: Profile
- Permission: `profile.view` · Roles: A (own), M (own), H (own), T (own), S (own)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "item": {
      "id": 1,
      "emp_code": "RNG-EMP-1010",
      "name": "Thirumurugan",
      "gender": "Male",
      "dob": "1994-08-21",
      "phone": "8545454545",
      "secondary_phone": null,
      "email": "thiru@renew.com",
      "address": "Madurai",
      "blood_group": "O+",
      "emergency_contact": "9000033333",
      "profile_photo": null,
      "designation": "HR",
      "department": "Operations",
      "branch": {
        "id": 1,
        "name": "Renew Madurai"
      },
      "reporting_to": null,
      "join_date": "2026-11-26",
      "employment_type": "Full time",
      "is_wfh": 0,
      "status": "Active",
      "role_name": "HR",
      "pan": "ABCDE****F",
      "aadhaar_last4": "4321",
      "uan": "1012345678",
      "bank_name": "HDFC Bank",
      "account_no_masked": "XXXXXX7890",
      "ifsc": "HDFC0001234",
      "salary": {
        "basic": 10000,
        "hra": 4000,
        "conveyance": 1600,
        "special": 4400,
        "pf_percent": 12,
        "esi_applicable": false,
        "professional_tax": 0
      },
      "monthly_gross": 20000,
      "monthly_net": 18200,
      "annual_ctc": 262200,
      "actions": [
        "view",
        "edit"
      ]
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"profile.view"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | own | ["view","edit"] | - | - |
| manager | own | ["view","edit"] | - | - |
| hr | own | ["view","edit"] | - | - |
| telecaller | own | ["view","edit"] | - | - |
| staff | own | ["view","edit"] | - | - |

#### C2.2 Update my profile

`PUT https://crm.renewhairandskincare.com/api/employee/{role_id}/profile`

- Screens: Profile
- Permission: `profile.update` · Roles: A (own), M (own), H (own), T (own), S (own)

| Body field | Type | Required | Rules |
|---|---|---|---|
| `phone` | string | no | 10 digit number |
| `secondary_phone` | string | no | 10 digit number |
| `address` | string | no | - |
| `blood_group` | string | no | - |
| `emergency_contact` | string | no | - |

Request body:
```json
{
  "phone": "8545454545",
  "secondary_phone": "9000011111",
  "address": "Madurai",
  "blood_group": "O+",
  "emergency_contact": "9000033333"
}
```

Response 200:
```json
{
  "success": true,
  "code": "UPDATED",
  "message": "Updated",
  "data": {
    "item": {
      "id": 1,
      "emp_code": "RNG-EMP-1010",
      "name": "Thirumurugan",
      "gender": "Male",
      "dob": "1994-08-21",
      "phone": "8545454545",
      "secondary_phone": null,
      "email": "thiru@renew.com",
      "address": "Madurai",
      "blood_group": "O+",
      "emergency_contact": "9000033333",
      "profile_photo": null,
      "designation": "HR",
      "department": "Operations",
      "branch": {
        "id": 1,
        "name": "Renew Madurai"
      },
      "reporting_to": null,
      "join_date": "2026-11-26",
      "employment_type": "Full time",
      "is_wfh": 0,
      "status": "Active",
      "role_name": "HR",
      "pan": "ABCDE****F",
      "aadhaar_last4": "4321",
      "uan": "1012345678",
      "bank_name": "HDFC Bank",
      "account_no_masked": "XXXXXX7890",
      "ifsc": "HDFC0001234",
      "salary": {
        "basic": 10000,
        "hra": 4000,
        "conveyance": 1600,
        "special": 4400,
        "pf_percent": 12,
        "esi_applicable": false,
        "professional_tax": 0
      },
      "monthly_gross": 20000,
      "monthly_net": 18200,
      "annual_ctc": 262200,
      "actions": [
        "view",
        "edit"
      ]
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"profile.update"}`
- **422** `{"success":false,"code":"VALIDATION_ERROR","message":"Please fix the highlighted fields.","data":null,"errors":{"phone":["Enter a 10 digit number."]}}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

---

### C3. Dashboard

| Method | Path | Name | Permission | Roles (scope) |
|---|---|---|---|---|
| GET | `/{r}/dashboard` | Get dashboard | `dashboard.view` | A (all), M (branch), H (hr), T (assigned), S (own) |

`{r}` = `{role_id}`. Roles: A Admin · M Manager · H HR · T Telecaller · S Staff.

#### C3.1 Get dashboard

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/dashboard`

- Screens: Dashboard (all widgets)
- Permission: `dashboard.view` · Roles: A (all), M (branch), H (hr), T (assigned), S (own)
- Note: The server decides the role group from the token and returns only that role's numbers (admin = company-wide, manager = own branch, ...). Which widgets appear comes from `dashboard.widgets` in login/bootstrap (any role); only when the server sends none does the app use its built-in widget list for the role group. Quick actions come from `quick_actions` the same way.

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "role": "manager",
    "stats": {
      "staff_total": 4,
      "staff_present": 3,
      "staff_on_leave": 1,
      "staff_late": 1,
      "walk_ins_today": 12,
      "walk_ins_new": 7,
      "walk_ins_returning": 5,
      "walk_ins_yesterday": 9,
      "bills_generated": 18,
      "bills_pending": 6,
      "bills_cancelled": 1,
      "payment_collected": 38400,
      "payment_cash": 12400,
      "payment_card": 9000,
      "payment_upi": 17000,
      "payment_due": 9600,
      "bills_amount": 48000,
      "leads_new": 14,
      "leads_converted_percent": 21,
      "appointments_total": 22,
      "appointments_today": 9,
      "stock_value": 182000,
      "lead_sources": [
        {
          "name": "Instagram",
          "count": 46
        },
        {
          "name": "Facebook",
          "count": 31
        }
      ],
      "revenue": {
        "series": [
          {
            "label": "Jul",
            "income": 310000,
            "expense": 220000
          },
          {
            "label": "Aug",
            "income": 345000,
            "expense": 236000
          }
        ]
      }
    },
    "pending_approvals": 3,
    "unread_notifications": 2
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"dashboard.view"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | all | ["view"] | - | - |
| manager | branch | ["view"] | - | - |
| hr | hr | ["view"] | - | - |
| telecaller | assigned | ["view"] | - | - |
| staff | own | ["view"] | - | - |

---

### C4. Notifications

| Method | Path | Name | Permission | Roles (scope) |
|---|---|---|---|---|
| GET | `/{r}/notifications` | List notifications | `notifications.list` | A (own), M (own), H (own), T (own), S (own) |
| PATCH | `/{r}/notifications/{id}/read` | Mark notification read | `notifications.update` | A (own), M (own), H (own), T (own), S (own) |
| POST | `/{r}/notifications/read-all` | Mark all read | `notifications.update` | A (own), M (own), H (own), T (own), S (own) |

`{r}` = `{role_id}`. Roles: A Admin · M Manager · H HR · T Telecaller · S Staff.

#### C4.1 List notifications

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/notifications`

- Screens: Notifications, Dashboard bell
- Permission: `notifications.list` · Roles: A (own), M (own), H (own), T (own), S (own)

Query: `page` (number (default 1)), `per_page` (number (default 20, max 100)), `search` (string), `sort` (string (field name, e.g. created_at)), `order` (asc\|desc (default desc)), `unread` (boolean)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "items": [
      {
        "id": "nt-5",
        "title": "New leave request",
        "body": "Varnalakshmi applied for 2 days leave",
        "time": "2h ago",
        "read": false,
        "approval_type": "leave",
        "actions": [
          "read"
        ]
      }
    ],
    "stats": [
      {
        "key": "unread",
        "label": "Unread",
        "value": 37,
        "icon": "bell",
        "tone": "amber",
        "filled": true
      }
    ],
    "filters": [
      {
        "key": "unread",
        "label": "Unread",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All unreads"
          }
        ],
        "note": "options are loaded from the server"
      }
    ],
    "tabs": [],
    "capabilities": {
      "create": false,
      "edit": false,
      "delete": false,
      "export": false
    }
  },
  "meta": {
    "pagination": {
      "page": 1,
      "per_page": 20,
      "total": 37,
      "total_pages": 2,
      "has_more": true
    }
  },
  "errors": null
}
```

Search + filter + sort + page: `GET https://crm.renewhairandskincare.com/api/employee/{role_id}/notifications?search=a&unread=value&sort=created_at&order=desc&page=1&per_page=10` → same shape, `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 10,
    "total": 1,
    "total_pages": 1,
    "has_more": false
  }
}
```

Empty list: `items: []` and `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 20,
    "total": 0,
    "total_pages": 0,
    "has_more": false
  }
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"notifications.list"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | own | ["read"] | {"create":false,"edit":false,"delete":false,"export":false} | - |
| manager | own | ["read"] | {"create":false,"edit":false,"delete":false,"export":false} | - |
| hr | own | ["read"] | {"create":false,"edit":false,"delete":false,"export":false} | - |
| telecaller | own | ["read"] | {"create":false,"edit":false,"delete":false,"export":false} | - |
| staff | own | ["read"] | {"create":false,"edit":false,"delete":false,"export":false} | - |

#### C4.2 Mark notification read

`PATCH https://crm.renewhairandskincare.com/api/employee/{role_id}/notifications/{id}/read`

- Screens: Notifications
- Permission: `notifications.update` · Roles: A (own), M (own), H (own), T (own), S (own)

Path: `id` (Notification id)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "Done",
  "data": {
    "item": {
      "id": "nt-5",
      "title": "New leave request",
      "body": "Varnalakshmi applied for 2 days leave",
      "time": "2h ago",
      "read": false,
      "approval_type": "leave",
      "actions": [
        "read"
      ]
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"notifications.update"}`
- **404** `{"success":false,"code":"NOT_FOUND","message":"Record not found.","data":null,"errors":null}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

#### C4.3 Mark all read

`POST https://crm.renewhairandskincare.com/api/employee/{role_id}/notifications/read-all`

- Screens: Notifications
- Permission: `notifications.update` · Roles: A (own), M (own), H (own), T (own), S (own)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "updated": 4
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"notifications.update"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

---

### C5. Approvals

| Method | Path | Name | Permission | Roles (scope) |
|---|---|---|---|---|
| GET | `/{r}/approvals` | List approvals | `approvals.list` | A (all), M (branch), H (hr) |
| POST | `/{r}/approvals/{id}/approve` | Approve request | `approvals.approve` | A (all), M (branch), H (hr) |
| POST | `/{r}/approvals/{id}/reject` | Reject request | `approvals.reject` | A (all), M (branch), H (hr) |

`{r}` = `{role_id}`. Roles: A Admin · M Manager · H HR · T Telecaller · S Staff.

#### C5.1 List approvals

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/approvals`

- Screens: Approvals, Dashboard approval hub
- Permission: `approvals.list` · Roles: A (all), M (branch), H (hr)
- Note: Types the role may see: admin + manager = leave, bill, product. hr = leave only (APPROVAL_RIGHTS in roles.ts).

Query: `page` (number (default 1)), `per_page` (number (default 20, max 100)), `search` (string), `sort` (string (field name, e.g. created_at)), `order` (asc\|desc (default desc)), `type` (leave\|bill\|product), `status` (pending\|approved\|rejected)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "items": [
      {
        "id": "lv-8",
        "type": "leave",
        "title": "Casual Leave - 2 days",
        "subtitle": "Varnalakshmi - HR",
        "requested_by": "Varnalakshmi",
        "employee": {
          "emp_id": "RNG-EMP-1007",
          "branch": "Renew Madurai",
          "joined": "2026-11-20"
        },
        "time": "2h ago",
        "highlight": "2 days",
        "details": [
          {
            "label": "From",
            "value": "12 Dec 2026"
          },
          {
            "label": "To",
            "value": "13 Dec 2026"
          },
          {
            "label": "Reason",
            "value": "Family function"
          }
        ],
        "status": "pending",
        "actions": [
          "approve",
          "reject"
        ]
      }
    ],
    "stats": [
      {
        "key": "pending",
        "label": "Pending",
        "value": 37,
        "icon": "alert",
        "tone": "amber",
        "filled": true
      },
      {
        "key": "approved",
        "label": "Approved",
        "value": 12,
        "icon": "check",
        "tone": "green",
        "filled": true
      },
      {
        "key": "rejected",
        "label": "Rejected",
        "value": 9,
        "icon": "close",
        "tone": "red",
        "filled": true
      }
    ],
    "filters": [
      {
        "key": "type",
        "label": "Type",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All type"
          },
          {
            "value": "leave",
            "label": "Leave",
            "count": 12
          },
          {
            "value": "bill",
            "label": "Bill",
            "count": 7
          },
          {
            "value": "product",
            "label": "Product",
            "count": 3
          }
        ]
      },
      {
        "key": "status",
        "label": "Status",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All status"
          },
          {
            "value": "pending",
            "label": "Pending",
            "count": 12
          },
          {
            "value": "approved",
            "label": "Approved",
            "count": 7
          },
          {
            "value": "rejected",
            "label": "Rejected",
            "count": 3
          }
        ]
      }
    ],
    "tabs": [
      {
        "key": "leave",
        "label": "Leave",
        "count": 37
      },
      {
        "key": "bill",
        "label": "Bills",
        "count": 12
      },
      {
        "key": "product",
        "label": "Products",
        "count": 9
      }
    ],
    "capabilities": {
      "create": false,
      "edit": false,
      "delete": false,
      "export": false
    }
  },
  "meta": {
    "pagination": {
      "page": 1,
      "per_page": 20,
      "total": 37,
      "total_pages": 2,
      "has_more": true
    }
  },
  "errors": null
}
```

Search + filter + sort + page: `GET https://crm.renewhairandskincare.com/api/employee/{role_id}/approvals?search=a&type=leave&sort=created_at&order=desc&page=1&per_page=10` → same shape, `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 10,
    "total": 1,
    "total_pages": 1,
    "has_more": false
  }
}
```

Empty list: `items: []` and `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 20,
    "total": 0,
    "total_pages": 0,
    "has_more": false
  }
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"approvals.list"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | all | ["approve","reject"] | {"create":false,"edit":false,"delete":false,"export":false} | - |
| manager | branch | ["approve","reject"] | {"create":false,"edit":false,"delete":false,"export":false} | - |
| hr | hr | ["approve","reject"] | {"create":false,"edit":false,"delete":false,"export":false} | - |

#### C5.2 Approve request

`POST https://crm.renewhairandskincare.com/api/employee/{role_id}/approvals/{id}/approve`

- Screens: Approvals
- Permission: `approvals.approve` · Roles: A (all), M (branch), H (hr)

Path: `id` (Approval id)

| Body field | Type | Required | Rules |
|---|---|---|---|
| `remarks` | string | no | - |

Request body:
```json
{
  "remarks": "Approved for the dates asked"
}
```

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "Done",
  "data": {
    "item": {
      "id": "lv-8",
      "type": "leave",
      "title": "Casual Leave - 2 days",
      "subtitle": "Varnalakshmi - HR",
      "requested_by": "Varnalakshmi",
      "employee": {
        "emp_id": "RNG-EMP-1007",
        "branch": "Renew Madurai",
        "joined": "2026-11-20"
      },
      "time": "2h ago",
      "highlight": "2 days",
      "details": [
        {
          "label": "From",
          "value": "12 Dec 2026"
        },
        {
          "label": "To",
          "value": "13 Dec 2026"
        },
        {
          "label": "Reason",
          "value": "Family function"
        }
      ],
      "status": "approved",
      "actions": [
        "view"
      ]
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"approvals.approve"}`
- **404** `{"success":false,"code":"NOT_FOUND","message":"Record not found.","data":null,"errors":null}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

#### C5.3 Reject request

`POST https://crm.renewhairandskincare.com/api/employee/{role_id}/approvals/{id}/reject`

- Screens: Approvals
- Permission: `approvals.reject` · Roles: A (all), M (branch), H (hr)

Path: `id` (Approval id)

| Body field | Type | Required | Rules |
|---|---|---|---|
| `remarks` | string | yes | required |

Request body:
```json
{
  "remarks": "Staff short that day"
}
```

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "Done",
  "data": {
    "item": {
      "id": "lv-8",
      "type": "leave",
      "title": "Casual Leave - 2 days",
      "subtitle": "Varnalakshmi - HR",
      "requested_by": "Varnalakshmi",
      "employee": {
        "emp_id": "RNG-EMP-1007",
        "branch": "Renew Madurai",
        "joined": "2026-11-20"
      },
      "time": "2h ago",
      "highlight": "2 days",
      "details": [
        {
          "label": "From",
          "value": "12 Dec 2026"
        },
        {
          "label": "To",
          "value": "13 Dec 2026"
        },
        {
          "label": "Reason",
          "value": "Family function"
        }
      ],
      "status": "rejected",
      "actions": [
        "view"
      ]
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"approvals.reject"}`
- **404** `{"success":false,"code":"NOT_FOUND","message":"Record not found.","data":null,"errors":null}`
- **422** `{"success":false,"code":"VALIDATION_ERROR","message":"Please fix the highlighted fields.","data":null,"errors":{"remarks":["Remarks is required."]}}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

---

### C6. Attendance

| Method | Path | Name | Permission | Roles (scope) |
|---|---|---|---|---|
| GET | `/{r}/attendance/today` | Today attendance | `attendance.view` | A (own), M (own), H (own), T (own), S (own) |
| POST | `/{r}/attendance/check-in` | Check in | `attendance.create` | A (own), M (own), H (own), T (own), S (own) |
| POST | `/{r}/attendance/check-out` | Check out | `attendance.update` | A (own), M (own), H (own), T (own), S (own) |
| GET | `/{r}/attendance/history` | My attendance history | `attendance.list` | A (own), M (own), H (own), T (own), S (own) |

`{r}` = `{role_id}`. Roles: A Admin · M Manager · H HR · T Telecaller · S Staff.

#### C6.1 Today attendance

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/attendance/today`

- Screens: Home - Mark attendance
- Permission: `attendance.view` · Roles: A (own), M (own), H (own), T (own), S (own)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "id": "ev-1",
    "type": "check_in",
    "at": "2026-12-07T09:41:10+05:30",
    "latitude": 9.9252,
    "longitude": 78.1198,
    "accuracy": 12.5,
    "mocked": false,
    "place": {
      "name": "Renew Madurai",
      "address": "KK Nagar, Madurai"
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"attendance.view"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | own | ["view"] | - | - |
| manager | own | ["view"] | - | - |
| hr | own | ["view"] | - | - |
| telecaller | own | ["view"] | - | - |
| staff | own | ["view"] | - | - |

#### C6.2 Check in

`POST https://crm.renewhairandskincare.com/api/employee/{role_id}/attendance/check-in`

- Screens: Home - Mark attendance
- Permission: `attendance.create` · Roles: A (own), M (own), H (own), T (own), S (own)
- Note: Rejected with 422 when `mocked` = true (fake GPS) or the user is outside the branch range.

| Body field | Type | Required | Rules |
|---|---|---|---|
| `latitude` | number | no | - |
| `longitude` | number | no | - |
| `accuracy` | number | no | (meters) |
| `mocked` | boolean | no | (fake GPS) |

Request body:
```json
{
  "latitude": 9.9252,
  "longitude": 78.1198,
  "accuracy": 12.5,
  "mocked": false
}
```

Response 201:
```json
{
  "success": true,
  "code": "CREATED",
  "message": "Created",
  "data": {
    "item": {
      "id": "ev-1",
      "type": "check_in",
      "at": "2026-12-07T09:41:10+05:30",
      "latitude": 9.9252,
      "longitude": 78.1198,
      "accuracy": 12.5,
      "mocked": false,
      "place": {
        "name": "Renew Madurai",
        "address": "KK Nagar, Madurai"
      },
      "actions": [
        "view"
      ]
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"attendance.create"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

#### C6.3 Check out

`POST https://crm.renewhairandskincare.com/api/employee/{role_id}/attendance/check-out`

- Screens: Home - Mark attendance, Auto logout
- Permission: `attendance.update` · Roles: A (own), M (own), H (own), T (own), S (own)

| Body field | Type | Required | Rules |
|---|---|---|---|
| `latitude` | number | no | - |
| `longitude` | number | no | - |
| `accuracy` | number | no | (meters) |
| `mocked` | boolean | no | (fake GPS) |

Request body:
```json
{
  "latitude": 9.9252,
  "longitude": 78.1198,
  "accuracy": 12.5,
  "mocked": false
}
```

Response 201:
```json
{
  "success": true,
  "code": "CREATED",
  "message": "Created",
  "data": {
    "item": {
      "id": "ev-1",
      "type": "check_in",
      "at": "2026-12-07T09:41:10+05:30",
      "latitude": 9.9252,
      "longitude": 78.1198,
      "accuracy": 12.5,
      "mocked": false,
      "place": {
        "name": "Renew Madurai",
        "address": "KK Nagar, Madurai"
      },
      "actions": [
        "view"
      ]
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"attendance.update"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

#### C6.4 My attendance history

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/attendance/history`

- Screens: Attendance History
- Permission: `attendance.list` · Roles: A (own), M (own), H (own), T (own), S (own)

Query: `page` (number (default 1)), `per_page` (number (default 20, max 100)), `search` (string), `sort` (string (field name, e.g. created_at)), `order` (asc\|desc (default desc)), `from` (date), `to` (date), `type` (login\|check_in\|logout\|auto_logout)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "items": [
      {
        "id": "ev-1",
        "type": "check_in",
        "at": "2026-12-07T09:41:10+05:30",
        "latitude": 9.9252,
        "longitude": 78.1198,
        "accuracy": 12.5,
        "mocked": false,
        "place": {
          "name": "Renew Madurai",
          "address": "KK Nagar, Madurai"
        },
        "actions": [
          "view"
        ]
      }
    ],
    "stats": [
      {
        "key": "total",
        "label": "Total",
        "value": 37,
        "icon": "list",
        "tone": "blue",
        "filled": true
      }
    ],
    "filters": [
      {
        "key": "from",
        "label": "From",
        "type": "date",
        "value": ""
      },
      {
        "key": "to",
        "label": "To",
        "type": "date",
        "value": ""
      },
      {
        "key": "type",
        "label": "Type",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All type"
          },
          {
            "value": "login",
            "label": "Login",
            "count": 12
          },
          {
            "value": "check_in",
            "label": "Check in",
            "count": 7
          },
          {
            "value": "logout",
            "label": "Logout",
            "count": 3
          },
          {
            "value": "auto_logout",
            "label": "Auto logout",
            "count": 1
          }
        ]
      }
    ],
    "tabs": [],
    "capabilities": {
      "create": false,
      "edit": false,
      "delete": false,
      "export": false
    }
  },
  "meta": {
    "pagination": {
      "page": 1,
      "per_page": 20,
      "total": 37,
      "total_pages": 2,
      "has_more": true
    }
  },
  "errors": null
}
```

Search + filter + sort + page: `GET https://crm.renewhairandskincare.com/api/employee/{role_id}/attendance/history?search=a&from=value&sort=created_at&order=desc&page=1&per_page=10` → same shape, `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 10,
    "total": 1,
    "total_pages": 1,
    "has_more": false
  }
}
```

Empty list: `items: []` and `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 20,
    "total": 0,
    "total_pages": 0,
    "has_more": false
  }
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"attendance.list"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | own | ["view"] | {"create":false,"edit":false,"delete":false,"export":false} | - |
| manager | own | ["view"] | {"create":false,"edit":false,"delete":false,"export":false} | - |
| hr | own | ["view"] | {"create":false,"edit":false,"delete":false,"export":false} | - |
| telecaller | own | ["view"] | {"create":false,"edit":false,"delete":false,"export":false} | - |
| staff | own | ["view"] | {"create":false,"edit":false,"delete":false,"export":false} | - |

---

### C7. Leads

| Method | Path | Name | Permission | Roles (scope) |
|---|---|---|---|---|
| GET | `/{r}/leads` | List Leads | `leads.list` | A (all), M (branch), T (assigned) |
| GET | `/{r}/leads/form` | Lead form schema | `leads.update` | A (all), M (branch), T (assigned) |
| GET | `/{r}/leads/{id}` | View Lead | `leads.view` | A (all), M (branch), T (assigned) |
| POST | `/{r}/leads` | Create Lead | `leads.create` | A (all), M (branch), T (assigned) |
| PUT | `/{r}/leads/{id}` | Update Lead | `leads.update` | A (all), M (branch), T (assigned) |
| DELETE | `/{r}/leads/{id}` | Delete Lead | `leads.delete` | A (all), M (branch), T (assigned) |
| GET | `/{r}/leads/options` | Lead dropdown options | `leads.list` | A (all), M (branch), T (assigned) |
| GET | `/{r}/leads/stats` | Lead statistics | `leads.list` | A (all), M (branch), T (assigned) |

`{r}` = `{role_id}`. Roles: A Admin · M Manager · H HR · T Telecaller · S Staff.

#### C7.1 List Leads

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/leads`

- Screens: Leads, Add Lead
- Permission: `leads.list` · Roles: A (all), M (branch), T (assigned)

Query: `page` (number (default 1)), `per_page` (number (default 20, max 100)), `search` (string), `sort` (string (field name, e.g. created_at)), `order` (asc\|desc (default desc)), `status` (new\|contacted\|followUp\|converted\|lost), `source` (string), `branch` (string), `telecaller` (string), `date` (all\|today\|week\|month), `from` (date), `to` (date)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "items": [
      {
        "id": "21",
        "name": "Meena Devi",
        "phone": "9876501234",
        "pincode": "625001",
        "source": "Instagram",
        "gender": "female",
        "service_category": "Hair treatment",
        "service_request": "Hair fall consultation",
        "status": "followUp",
        "belongs_to": "branch",
        "branch": "Renew Madurai",
        "telecaller": "Sathya",
        "address": "KK Nagar, Madurai",
        "reason": "Wants evening slot",
        "created_at": "2026-12-05T10:15:00+05:30",
        "next_follow_up": "2026-12-08T11:00:00+05:30",
        "contacted": true,
        "actions": [
          "view",
          "edit",
          "delete"
        ]
      }
    ],
    "stats": [
      {
        "key": "total",
        "label": "Total leads",
        "value": 37,
        "icon": "target",
        "tone": "blue",
        "filled": true
      },
      {
        "key": "new",
        "label": "New",
        "value": 12,
        "icon": "plus",
        "tone": "green",
        "filled": true
      },
      {
        "key": "converted",
        "label": "Converted",
        "value": 9,
        "icon": "check",
        "tone": "purple",
        "filled": true
      },
      {
        "key": "lost",
        "label": "Lost",
        "value": 4,
        "icon": "alert",
        "tone": "red",
        "filled": true
      }
    ],
    "filters": [
      {
        "key": "status",
        "label": "Status",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All status"
          },
          {
            "value": "new",
            "label": "New",
            "count": 12
          },
          {
            "value": "contacted",
            "label": "Contacted",
            "count": 7
          },
          {
            "value": "followUp",
            "label": "FollowUp",
            "count": 3
          },
          {
            "value": "converted",
            "label": "Converted",
            "count": 1
          },
          {
            "value": "lost",
            "label": "Lost",
            "count": 5
          }
        ]
      },
      {
        "key": "source",
        "label": "Source",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All sources"
          }
        ],
        "note": "options are loaded from the server"
      },
      {
        "key": "branch",
        "label": "Branch",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All branches"
          }
        ],
        "note": "options are loaded from the server"
      },
      {
        "key": "telecaller",
        "label": "Telecaller",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All telecallers"
          }
        ],
        "note": "options are loaded from the server"
      },
      {
        "key": "date",
        "label": "Date",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All date"
          },
          {
            "value": "all",
            "label": "All",
            "count": 12
          },
          {
            "value": "today",
            "label": "Today",
            "count": 7
          },
          {
            "value": "week",
            "label": "Week",
            "count": 3
          },
          {
            "value": "month",
            "label": "Month",
            "count": 1
          }
        ]
      },
      {
        "key": "from",
        "label": "From",
        "type": "date",
        "value": ""
      },
      {
        "key": "to",
        "label": "To",
        "type": "date",
        "value": ""
      }
    ],
    "tabs": [],
    "capabilities": {
      "create": true,
      "edit": true,
      "delete": true,
      "export": false
    }
  },
  "meta": {
    "pagination": {
      "page": 1,
      "per_page": 20,
      "total": 37,
      "total_pages": 2,
      "has_more": true
    }
  },
  "errors": null
}
```

Search + filter + sort + page: `GET https://crm.renewhairandskincare.com/api/employee/{role_id}/leads?search=a&status=new&sort=created_at&order=desc&page=1&per_page=10` → same shape, `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 10,
    "total": 1,
    "total_pages": 1,
    "has_more": false
  }
}
```

Empty list: `items: []` and `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 20,
    "total": 0,
    "total_pages": 0,
    "has_more": false
  }
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"leads.list"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | all | ["view","edit","delete"] | {"create":true,"edit":true,"delete":true,"export":false} | - |
| manager | branch | ["view","edit","delete"] | {"create":true,"edit":true,"delete":true,"export":false} | - |
| telecaller | assigned | ["view","edit","delete"] | {"create":true,"edit":true,"delete":true,"export":false} | - |

#### C7.2 Lead form schema

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/leads/form`

- Screens: Leads, Add Lead
- Permission: `leads.update` · Roles: A (all), M (branch), T (assigned)

Query: `id` (optional: record id when editing)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "fields": [
      {
        "key": "name",
        "label": "Name",
        "type": "text",
        "required": true,
        "placeholder": "",
        "validation": {
          "rules": [
            "required",
            "max 120 chars"
          ]
        }
      },
      {
        "key": "phone",
        "label": "Phone",
        "type": "phone",
        "required": true,
        "placeholder": "",
        "validation": {
          "rules": [
            "required",
            "10 digit number"
          ]
        }
      },
      {
        "key": "pincode",
        "label": "Pincode",
        "type": "text",
        "required": false,
        "placeholder": "",
        "validation": {
          "rules": [
            "6 digit number"
          ]
        }
      },
      {
        "key": "source",
        "label": "Source",
        "type": "text",
        "required": true,
        "placeholder": "",
        "validation": {
          "rules": [
            "required"
          ]
        }
      },
      {
        "key": "gender",
        "label": "Gender",
        "type": "select",
        "required": false,
        "placeholder": "",
        "options": [
          {
            "value": "male",
            "label": "Male"
          },
          {
            "value": "female",
            "label": "Female"
          },
          {
            "value": "other",
            "label": "Other"
          }
        ],
        "validation": {
          "rules": [
            "one of: male, female, other"
          ]
        }
      },
      {
        "key": "service_category",
        "label": "Service category",
        "type": "text",
        "required": true,
        "placeholder": "",
        "validation": {
          "rules": [
            "required"
          ]
        }
      },
      {
        "key": "status",
        "label": "Status",
        "type": "select",
        "required": true,
        "placeholder": "",
        "options": [
          {
            "value": "new",
            "label": "New"
          },
          {
            "value": "contacted",
            "label": "Contacted"
          },
          {
            "value": "followUp",
            "label": "FollowUp"
          },
          {
            "value": "converted",
            "label": "Converted"
          },
          {
            "value": "lost",
            "label": "Lost"
          }
        ],
        "validation": {
          "rules": [
            "required",
            "one of: new, contacted, followUp, converted, lost"
          ]
        }
      },
      {
        "key": "belongs_to",
        "label": "Belongs to",
        "type": "select",
        "required": true,
        "placeholder": "",
        "options": [
          {
            "value": "branch",
            "label": "Branch"
          },
          {
            "value": "franchise",
            "label": "Franchise"
          }
        ],
        "validation": {
          "rules": [
            "required",
            "one of: branch, franchise"
          ]
        }
      },
      {
        "key": "branch",
        "label": "Branch",
        "type": "text",
        "required": false,
        "placeholder": "",
        "validation": {
          "rules": []
        }
      },
      {
        "key": "telecaller",
        "label": "Telecaller",
        "type": "text",
        "required": false,
        "placeholder": "",
        "validation": {
          "rules": []
        }
      },
      {
        "key": "address",
        "label": "Address",
        "type": "textarea",
        "required": false,
        "placeholder": "",
        "validation": {
          "rules": []
        }
      },
      {
        "key": "reason",
        "label": "Reason",
        "type": "textarea",
        "required": false,
        "placeholder": "",
        "validation": {
          "rules": []
        }
      }
    ],
    "values": {
      "id": "21",
      "name": "Meena Devi",
      "phone": "9876501234",
      "pincode": "625001",
      "source": "Instagram",
      "gender": "female",
      "service_category": "Hair treatment",
      "service_request": "Hair fall consultation",
      "status": "followUp",
      "belongs_to": "branch",
      "branch": "Renew Madurai",
      "telecaller": "Sathya",
      "address": "KK Nagar, Madurai",
      "reason": "Wants evening slot",
      "created_at": "2026-12-05T10:15:00+05:30",
      "next_follow_up": "2026-12-08T11:00:00+05:30",
      "contacted": true
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"leads.update"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

#### C7.3 View Lead

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/leads/{id}`

- Screens: Leads, Add Lead
- Permission: `leads.view` · Roles: A (all), M (branch), T (assigned)

Path: `id` (Lead id)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "item": {
      "id": "21",
      "name": "Meena Devi",
      "phone": "9876501234",
      "pincode": "625001",
      "source": "Instagram",
      "gender": "female",
      "service_category": "Hair treatment",
      "service_request": "Hair fall consultation",
      "status": "followUp",
      "belongs_to": "branch",
      "branch": "Renew Madurai",
      "telecaller": "Sathya",
      "address": "KK Nagar, Madurai",
      "reason": "Wants evening slot",
      "created_at": "2026-12-05T10:15:00+05:30",
      "next_follow_up": "2026-12-08T11:00:00+05:30",
      "contacted": true,
      "actions": [
        "view",
        "edit",
        "delete"
      ]
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"leads.view"}`
- **404** `{"success":false,"code":"NOT_FOUND","message":"Record not found.","data":null,"errors":null}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | all | ["view","edit","delete"] | - | - |
| manager | branch | ["view","edit","delete"] | - | - |
| telecaller | assigned | ["view","edit","delete"] | - | - |

#### C7.4 Create Lead

`POST https://crm.renewhairandskincare.com/api/employee/{role_id}/leads`

- Screens: Leads, Add Lead
- Permission: `leads.create` · Roles: A (all), M (branch), T (assigned)

| Body field | Type | Required | Rules |
|---|---|---|---|
| `name` | string | yes | required; max 120 chars |
| `phone` | string | yes | required; 10 digit number |
| `pincode` | string | no | 6 digit number |
| `source` | string | yes | required |
| `gender` | "male"\|"female"\|"other" | no | one of: male, female, other |
| `service_category` | string | yes | required |
| `status` | "new"\|"contacted"\|"followUp"\|"converted"\|"lost" | yes | required; one of: new, contacted, followUp, converted, lost |
| `belongs_to` | "branch"\|"franchise" | yes | required; one of: branch, franchise |
| `branch` | string | no | Branch name |
| `telecaller` | string | no | Assigned telecaller (name) |
| `address` | string | no | Address |
| `reason` | string | no | Reason / note |

Request body:
```json
{
  "name": "Meena Devi",
  "phone": "9876501234",
  "pincode": "625001",
  "source": "Instagram",
  "gender": "female",
  "service_category": "Hair treatment",
  "status": "new",
  "belongs_to": "branch",
  "branch": "Renew Madurai",
  "telecaller": "Sathya",
  "address": "KK Nagar, Madurai",
  "reason": ""
}
```

Response 201:
```json
{
  "success": true,
  "code": "CREATED",
  "message": "Created",
  "data": {
    "item": {
      "id": "21",
      "name": "Meena Devi",
      "phone": "9876501234",
      "pincode": "625001",
      "source": "Instagram",
      "gender": "female",
      "service_category": "Hair treatment",
      "service_request": "Hair fall consultation",
      "status": "followUp",
      "belongs_to": "branch",
      "branch": "Renew Madurai",
      "telecaller": "Sathya",
      "address": "KK Nagar, Madurai",
      "reason": "Wants evening slot",
      "created_at": "2026-12-05T10:15:00+05:30",
      "next_follow_up": "2026-12-08T11:00:00+05:30",
      "contacted": true,
      "actions": [
        "view",
        "edit",
        "delete"
      ]
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"leads.create"}`
- **422** `{"success":false,"code":"VALIDATION_ERROR","message":"Please fix the highlighted fields.","data":null,"errors":{"name":["Name is required."],"phone":["Enter a 10 digit number."]}}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

#### C7.5 Update Lead

`PUT https://crm.renewhairandskincare.com/api/employee/{role_id}/leads/{id}`

- Screens: Leads, Add Lead
- Permission: `leads.update` · Roles: A (all), M (branch), T (assigned)

Path: `id` (Lead id)

| Body field | Type | Required | Rules |
|---|---|---|---|
| `name` | string | no | max 120 chars |
| `phone` | string | no | 10 digit number |
| `pincode` | string | no | 6 digit number |
| `source` | string | no | Lead source (see /leads/options) |
| `gender` | "male"\|"female"\|"other" | no | one of: male, female, other |
| `service_category` | string | no | Service the lead asked for |
| `status` | "new"\|"contacted"\|"followUp"\|"converted"\|"lost" | no | one of: new, contacted, followUp, converted, lost |
| `belongs_to` | "branch"\|"franchise" | no | one of: branch, franchise |
| `branch` | string | no | Branch name |
| `telecaller` | string | no | Assigned telecaller (name) |
| `address` | string | no | Address |
| `reason` | string | no | Reason / note |

Request body:
```json
{
  "status": "converted",
  "reason": "Booked consultation"
}
```

Response 200:
```json
{
  "success": true,
  "code": "UPDATED",
  "message": "Updated",
  "data": {
    "item": {
      "id": "21",
      "name": "Meena Devi",
      "phone": "9876501234",
      "pincode": "625001",
      "source": "Instagram",
      "gender": "female",
      "service_category": "Hair treatment",
      "service_request": "Hair fall consultation",
      "status": "followUp",
      "belongs_to": "branch",
      "branch": "Renew Madurai",
      "telecaller": "Sathya",
      "address": "KK Nagar, Madurai",
      "reason": "Wants evening slot",
      "created_at": "2026-12-05T10:15:00+05:30",
      "next_follow_up": "2026-12-08T11:00:00+05:30",
      "contacted": true,
      "actions": [
        "view",
        "edit",
        "delete"
      ]
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"leads.update"}`
- **404** `{"success":false,"code":"NOT_FOUND","message":"Record not found.","data":null,"errors":null}`
- **422** `{"success":false,"code":"VALIDATION_ERROR","message":"Please fix the highlighted fields.","data":null,"errors":{"phone":["Enter a 10 digit number."]}}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

#### C7.6 Delete Lead

`DELETE https://crm.renewhairandskincare.com/api/employee/{role_id}/leads/{id}`

- Screens: Leads, Add Lead
- Permission: `leads.delete` · Roles: A (all), M (branch), T (assigned)
- 409 example: "This lead has follow-ups. Close them first."

Path: `id` (Lead id)

Response 200:
```json
{
  "success": true,
  "code": "DELETED",
  "message": "Deleted",
  "data": {
    "id": "21",
    "deleted": true
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"leads.delete"}`
- **404** `{"success":false,"code":"NOT_FOUND","message":"Record not found.","data":null,"errors":null}`
- **409** `{"success":false,"code":"CONFLICT","message":"This lead has follow-ups. Close them first.","data":null,"errors":null}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

#### C7.7 Lead dropdown options

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/leads/options`

- Screens: Leads, Add Lead
- Permission: `leads.list` · Roles: A (all), M (branch), T (assigned)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "sources": [
      "Instagram",
      "Facebook",
      "Walk-in",
      "Referral"
    ],
    "services": [
      "Hair treatment",
      "Skin treatment",
      "Slimming",
      "Laser"
    ],
    "branches": [
      "Renew Madurai",
      "Chennai"
    ],
    "telecallers": [
      "Sathya",
      "Thiru"
    ]
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"leads.list"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

#### C7.8 Lead statistics

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/leads/stats`

- Screens: Leads (top cards)
- Permission: `leads.list` · Roles: A (all), M (branch), T (assigned)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "total": 128,
    "follow_ups_today": 9,
    "overdue": 4,
    "not_contacted": 17,
    "conversion_rate": 21
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"leads.list"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

---

### C8. Follow-ups

| Method | Path | Name | Permission | Roles (scope) |
|---|---|---|---|---|
| GET | `/{r}/follow-ups` | List follow-ups | `followups.list` | A (all), M (branch), T (assigned) |
| GET | `/{r}/follow-ups/stats` | Follow-up statistics | `followups.list` | A (all), M (branch), T (assigned) |
| GET | `/{r}/follow-ups/{id}` | Follow-up detail with notes | `followups.view` | A (all), M (branch), T (assigned) |
| POST | `/{r}/follow-ups/{id}/notes` | Add call note / update follow-up | `followups.update` | A (all), M (branch), T (assigned) |

`{r}` = `{role_id}`. Roles: A Admin · M Manager · H HR · T Telecaller · S Staff.

#### C8.1 List follow-ups

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/follow-ups`

- Screens: Follow-ups
- Permission: `followups.list` · Roles: A (all), M (branch), T (assigned)

Query: `page` (number (default 1)), `per_page` (number (default 20, max 100)), `search` (string), `sort` (string (field name, e.g. created_at)), `order` (asc\|desc (default desc)), `state` (pending\|completed\|appointment), `type` (call\|visit\|whatsapp), `source` (string), `branch` (string), `telecaller` (string), `date` (all\|today\|week\|month)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "items": [
      {
        "id": "f-77",
        "lead_id": "21",
        "name": "Meena Devi",
        "phone": "9876501234",
        "source": "Instagram",
        "service_category": "Hair treatment",
        "branch": "Renew Madurai",
        "telecaller": "Sathya",
        "type": "call",
        "state": "pending",
        "count": 2,
        "date": "2026-12-08T11:00:00+05:30",
        "actions": [
          "view",
          "notes"
        ]
      }
    ],
    "stats": [
      {
        "key": "total",
        "label": "Total",
        "value": 37,
        "icon": "refresh",
        "tone": "blue",
        "filled": true
      },
      {
        "key": "due_today",
        "label": "Due today",
        "value": 12,
        "icon": "calendar",
        "tone": "amber",
        "filled": true
      },
      {
        "key": "completed",
        "label": "Completed",
        "value": 9,
        "icon": "check",
        "tone": "green",
        "filled": true
      },
      {
        "key": "appointments",
        "label": "Appointments",
        "value": 4,
        "icon": "calendar",
        "tone": "purple",
        "filled": true
      }
    ],
    "filters": [
      {
        "key": "state",
        "label": "State",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All state"
          },
          {
            "value": "pending",
            "label": "Pending",
            "count": 12
          },
          {
            "value": "completed",
            "label": "Completed",
            "count": 7
          },
          {
            "value": "appointment",
            "label": "Appointment",
            "count": 3
          }
        ]
      },
      {
        "key": "type",
        "label": "Type",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All type"
          },
          {
            "value": "call",
            "label": "Call",
            "count": 12
          },
          {
            "value": "visit",
            "label": "Visit",
            "count": 7
          },
          {
            "value": "whatsapp",
            "label": "Whatsapp",
            "count": 3
          }
        ]
      },
      {
        "key": "source",
        "label": "Source",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All sources"
          }
        ],
        "note": "options are loaded from the server"
      },
      {
        "key": "branch",
        "label": "Branch",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All branches"
          }
        ],
        "note": "options are loaded from the server"
      },
      {
        "key": "telecaller",
        "label": "Telecaller",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All telecallers"
          }
        ],
        "note": "options are loaded from the server"
      },
      {
        "key": "date",
        "label": "Date",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All date"
          },
          {
            "value": "all",
            "label": "All",
            "count": 12
          },
          {
            "value": "today",
            "label": "Today",
            "count": 7
          },
          {
            "value": "week",
            "label": "Week",
            "count": 3
          },
          {
            "value": "month",
            "label": "Month",
            "count": 1
          }
        ]
      }
    ],
    "tabs": [],
    "capabilities": {
      "create": false,
      "edit": false,
      "delete": false,
      "export": false
    }
  },
  "meta": {
    "pagination": {
      "page": 1,
      "per_page": 20,
      "total": 37,
      "total_pages": 2,
      "has_more": true
    }
  },
  "errors": null
}
```

Search + filter + sort + page: `GET https://crm.renewhairandskincare.com/api/employee/{role_id}/follow-ups?search=a&state=pending&sort=created_at&order=desc&page=1&per_page=10` → same shape, `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 10,
    "total": 1,
    "total_pages": 1,
    "has_more": false
  }
}
```

Empty list: `items: []` and `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 20,
    "total": 0,
    "total_pages": 0,
    "has_more": false
  }
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"followups.list"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | all | ["view","notes"] | {"create":false,"edit":false,"delete":false,"export":false} | - |
| manager | branch | ["view","notes"] | {"create":false,"edit":false,"delete":false,"export":false} | - |
| telecaller | assigned | ["view","notes"] | {"create":false,"edit":false,"delete":false,"export":false} | - |

#### C8.2 Follow-up statistics

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/follow-ups/stats`

- Screens: Follow-ups (top cards)
- Permission: `followups.list` · Roles: A (all), M (branch), T (assigned)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "total_leads": 40,
    "total": 62,
    "due_today": 9,
    "completed": 31,
    "appointments": 6
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"followups.list"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

#### C8.3 Follow-up detail with notes

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/follow-ups/{id}`

- Screens: Follow-up Detail
- Permission: `followups.view` · Roles: A (all), M (branch), T (assigned)

Path: `id` (Follow-up id)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "item": {
      "id": "f-77",
      "lead_id": "21",
      "name": "Meena Devi",
      "phone": "9876501234",
      "source": "Instagram",
      "service_category": "Hair treatment",
      "branch": "Renew Madurai",
      "telecaller": "Sathya",
      "type": "call",
      "state": "pending",
      "count": 2,
      "date": "2026-12-08T11:00:00+05:30",
      "lead_status": "Contacted",
      "gender": "female",
      "service_request": "Hair fall consultation",
      "notes": [
        {
          "id": "n-1",
          "author": "Sathya",
          "at": "2026-12-06T12:10:00+05:30",
          "text": "Asked to call back after 11 AM"
        }
      ],
      "actions": [
        "view",
        "notes"
      ]
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"followups.view"}`
- **404** `{"success":false,"code":"NOT_FOUND","message":"Record not found.","data":null,"errors":null}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | all | ["view","notes"] | - | - |
| manager | branch | ["view","notes"] | - | - |
| telecaller | assigned | ["view","notes"] | - | - |

#### C8.4 Add call note / update follow-up

`POST https://crm.renewhairandskincare.com/api/employee/{role_id}/follow-ups/{id}/notes`

- Screens: Follow-up Detail
- Permission: `followups.update` · Roles: A (all), M (branch), T (assigned)

Path: `id` (Follow-up id)

| Body field | Type | Required | Rules |
|---|---|---|---|
| `text` | string | yes | required |
| `state` | pending\|completed\|appointment | no | one of: pending, completed, appointment |
| `next_date` | datetime | no | (next follow-up) |

Request body:
```json
{
  "text": "Booked appointment",
  "state": "appointment",
  "next_date": null
}
```

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "Done",
  "data": {
    "item": {
      "id": "f-77",
      "lead_id": "21",
      "name": "Meena Devi",
      "phone": "9876501234",
      "source": "Instagram",
      "service_category": "Hair treatment",
      "branch": "Renew Madurai",
      "telecaller": "Sathya",
      "type": "call",
      "state": "pending",
      "count": 2,
      "date": "2026-12-08T11:00:00+05:30",
      "lead_status": "Contacted",
      "gender": "female",
      "service_request": "Hair fall consultation",
      "notes": [
        {
          "id": "n-1",
          "author": "Sathya",
          "at": "2026-12-06T12:10:00+05:30",
          "text": "Asked to call back after 11 AM"
        }
      ],
      "actions": [
        "view",
        "notes"
      ]
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"followups.update"}`
- **404** `{"success":false,"code":"NOT_FOUND","message":"Record not found.","data":null,"errors":null}`
- **422** `{"success":false,"code":"VALIDATION_ERROR","message":"Please fix the highlighted fields.","data":null,"errors":{"text":["Text is required."]}}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

---

### C9. Call Center

| Method | Path | Name | Permission | Roles (scope) |
|---|---|---|---|---|
| GET | `/{r}/calls` | List calls | `calls.list` | A (all), M (branch), T (own) |
| GET | `/{r}/calls/summary` | Call summary (last 30 days) | `calls.list` | A (all), M (branch), T (own) |
| GET | `/{r}/calls/{id}/recording` | Call recording URL | `calls.view` | A (all), M (branch), T (own) |

`{r}` = `{role_id}`. Roles: A Admin · M Manager · H HR · T Telecaller · S Staff.

#### C9.1 List calls

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/calls`

- Screens: Call Center - Calls
- Permission: `calls.list` · Roles: A (all), M (branch), T (own)

Query: `page` (number (default 1)), `per_page` (number (default 20, max 100)), `search` (string), `sort` (string (field name, e.g. created_at)), `order` (asc\|desc (default desc)), `direction` (Inbound\|Outbound), `status` (Completed\|Missed), `outcome` (string), `branch` (string), `telecaller` (string), `from` (date), `to` (date)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "items": [
      {
        "id": "OUT-20261124130832-NJAY2",
        "phone": "9854564558",
        "customer": "Mohan",
        "direction": "Outbound",
        "branch": "Renew Madurai",
        "telecaller": "Sathya",
        "status": "Completed",
        "outcome": "follow up",
        "duration": "00:17",
        "recording": true,
        "date": "2026-11-24T13:08:32+05:30",
        "actions": []
      }
    ],
    "stats": [
      {
        "key": "total",
        "label": "Calls",
        "value": 37,
        "icon": "phone",
        "tone": "blue",
        "filled": true
      },
      {
        "key": "answered",
        "label": "Answered",
        "value": 12,
        "icon": "check",
        "tone": "green",
        "filled": true
      },
      {
        "key": "missed",
        "label": "Missed",
        "value": 9,
        "icon": "alert",
        "tone": "red",
        "filled": true
      },
      {
        "key": "converted",
        "label": "Converted",
        "value": 4,
        "icon": "target",
        "tone": "purple",
        "filled": true
      }
    ],
    "filters": [
      {
        "key": "direction",
        "label": "Direction",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All direction"
          },
          {
            "value": "Inbound",
            "label": "Inbound",
            "count": 12
          },
          {
            "value": "Outbound",
            "label": "Outbound",
            "count": 7
          }
        ]
      },
      {
        "key": "status",
        "label": "Status",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All status"
          },
          {
            "value": "Completed",
            "label": "Completed",
            "count": 12
          },
          {
            "value": "Missed",
            "label": "Missed",
            "count": 7
          }
        ]
      },
      {
        "key": "outcome",
        "label": "Outcome",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All outcomes"
          }
        ],
        "note": "options are loaded from the server"
      },
      {
        "key": "branch",
        "label": "Branch",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All branches"
          }
        ],
        "note": "options are loaded from the server"
      },
      {
        "key": "telecaller",
        "label": "Telecaller",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All telecallers"
          }
        ],
        "note": "options are loaded from the server"
      },
      {
        "key": "from",
        "label": "From",
        "type": "date",
        "value": ""
      },
      {
        "key": "to",
        "label": "To",
        "type": "date",
        "value": ""
      }
    ],
    "tabs": [
      {
        "key": "calls",
        "label": "Calls",
        "count": 37
      },
      {
        "key": "overview",
        "label": "Overview",
        "count": 12
      }
    ],
    "capabilities": {
      "create": false,
      "edit": false,
      "delete": false,
      "export": false
    }
  },
  "meta": {
    "pagination": {
      "page": 1,
      "per_page": 20,
      "total": 37,
      "total_pages": 2,
      "has_more": true
    }
  },
  "errors": null
}
```

Search + filter + sort + page: `GET https://crm.renewhairandskincare.com/api/employee/{role_id}/calls?search=a&direction=Inbound&sort=created_at&order=desc&page=1&per_page=10` → same shape, `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 10,
    "total": 1,
    "total_pages": 1,
    "has_more": false
  }
}
```

Empty list: `items: []` and `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 20,
    "total": 0,
    "total_pages": 0,
    "has_more": false
  }
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"calls.list"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | all | [] | {"create":false,"edit":false,"delete":false,"export":false} | - |
| manager | branch | [] | {"create":false,"edit":false,"delete":false,"export":false} | - |
| telecaller | own | [] | {"create":false,"edit":false,"delete":false,"export":false} | - |

#### C9.2 Call summary (last 30 days)

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/calls/summary`

- Screens: Call Center - Overview
- Permission: `calls.list` · Roles: A (all), M (branch), T (own)

Query: `from` (date), `to` (date), `branch` (string)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "total": 34,
    "inbound": 0,
    "outbound": 34,
    "answered": 34,
    "answer_rate": 100,
    "missed": 1,
    "appointments": 0,
    "converted": 1,
    "follow_ups": 26,
    "avg_talk": "00:52"
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"calls.list"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | all | ["view"] | - | - |
| manager | branch | ["view"] | - | - |
| telecaller | own | ["view"] | - | - |

#### C9.3 Call recording URL

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/calls/{id}/recording`

- Screens: Call Center - Calls (play)
- Permission: `calls.view` · Roles: A (all), M (branch), T (own)

Path: `id` (Call id)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "url": "https://crm.renewhairandskincare.com/recordings/OUT-20261124130832-NJAY2.mp3",
    "expires_in": 300
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"calls.view"}`
- **404** `{"success":false,"code":"NOT_FOUND","message":"Record not found.","data":null,"errors":null}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

---

### C10. Appointments

| Method | Path | Name | Permission | Roles (scope) |
|---|---|---|---|---|
| GET | `/{r}/appointments` | List Appointments | `appointments.list` | A (all), M (branch), S (branch) |
| GET | `/{r}/appointments/form` | Appointment form schema | `appointments.update` | A (all), M (branch), S (branch) |
| GET | `/{r}/appointments/{id}` | View Appointment | `appointments.view` | A (all), M (branch), S (branch) |
| POST | `/{r}/appointments` | Create Appointment | `appointments.create` | A (all), M (branch), S (branch) |
| PUT | `/{r}/appointments/{id}` | Update Appointment | `appointments.update` | A (all), M (branch), S (branch) |
| DELETE | `/{r}/appointments/{id}` | Delete Appointment | `appointments.delete` | A (all), M (branch), S (branch) |

`{r}` = `{role_id}`. Roles: A Admin · M Manager · H HR · T Telecaller · S Staff.

#### C10.1 List Appointments

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/appointments`

- Screens: Appointments, Add Appointment
- Permission: `appointments.list` · Roles: A (all), M (branch), S (branch)

Query: `page` (number (default 1)), `per_page` (number (default 20, max 100)), `search` (string), `sort` (string (field name, e.g. created_at)), `order` (asc\|desc (default desc)), `status` (scheduled\|consultation\|awaitingTerms\|converted\|cancelled), `date` (YYYY-MM-DD), `from` (date), `to` (date), `branch` (string), `doctor` (string), `period` (morning\|afternoon\|evening)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "items": [
      {
        "id": "ap-31",
        "name": "Karthik Raj",
        "phone": "9765432109",
        "email": "karthik@example.com",
        "gender": "male",
        "age": "29",
        "address": "Anna Nagar, Chennai",
        "pincode": "600040",
        "source": "Walk-in",
        "date": "2026-12-08",
        "time": "11:30",
        "branch": "Chennai Renew +",
        "doctor": "Dr. Raja",
        "notes": "",
        "treatment": "Hair consultation",
        "amount": 1500,
        "payment": "pending",
        "status": "scheduled",
        "actions": [
          "view",
          "edit",
          "delete"
        ]
      }
    ],
    "stats": [
      {
        "key": "today",
        "label": "Today",
        "value": 37,
        "icon": "calendar",
        "tone": "blue",
        "filled": true
      },
      {
        "key": "upcoming",
        "label": "Upcoming",
        "value": 12,
        "icon": "refresh",
        "tone": "green",
        "filled": true
      },
      {
        "key": "converted",
        "label": "Converted",
        "value": 9,
        "icon": "check",
        "tone": "purple",
        "filled": true
      },
      {
        "key": "cancelled",
        "label": "Cancelled",
        "value": 4,
        "icon": "alert",
        "tone": "red",
        "filled": true
      }
    ],
    "filters": [
      {
        "key": "status",
        "label": "Status",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All status"
          },
          {
            "value": "scheduled",
            "label": "Scheduled",
            "count": 12
          },
          {
            "value": "consultation",
            "label": "Consultation",
            "count": 7
          },
          {
            "value": "awaitingTerms",
            "label": "AwaitingTerms",
            "count": 3
          },
          {
            "value": "converted",
            "label": "Converted",
            "count": 1
          },
          {
            "value": "cancelled",
            "label": "Cancelled",
            "count": 5
          }
        ]
      },
      {
        "key": "date",
        "label": "Date",
        "type": "date",
        "value": ""
      },
      {
        "key": "from",
        "label": "From",
        "type": "date",
        "value": ""
      },
      {
        "key": "to",
        "label": "To",
        "type": "date",
        "value": ""
      },
      {
        "key": "branch",
        "label": "Branch",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All branches"
          }
        ],
        "note": "options are loaded from the server"
      },
      {
        "key": "doctor",
        "label": "Doctor",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All doctors"
          }
        ],
        "note": "options are loaded from the server"
      },
      {
        "key": "period",
        "label": "Period",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All period"
          },
          {
            "value": "morning",
            "label": "Morning",
            "count": 12
          },
          {
            "value": "afternoon",
            "label": "Afternoon",
            "count": 7
          },
          {
            "value": "evening",
            "label": "Evening",
            "count": 3
          }
        ]
      }
    ],
    "tabs": [],
    "capabilities": {
      "create": true,
      "edit": true,
      "delete": true,
      "export": false
    }
  },
  "meta": {
    "pagination": {
      "page": 1,
      "per_page": 20,
      "total": 37,
      "total_pages": 2,
      "has_more": true
    }
  },
  "errors": null
}
```

Search + filter + sort + page: `GET https://crm.renewhairandskincare.com/api/employee/{role_id}/appointments?search=a&status=scheduled&sort=created_at&order=desc&page=1&per_page=10` → same shape, `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 10,
    "total": 1,
    "total_pages": 1,
    "has_more": false
  }
}
```

Empty list: `items: []` and `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 20,
    "total": 0,
    "total_pages": 0,
    "has_more": false
  }
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"appointments.list"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | all | ["view","edit","delete"] | {"create":true,"edit":true,"delete":true,"export":false} | - |
| manager | branch | ["view","edit","delete"] | {"create":true,"edit":true,"delete":true,"export":false} | - |
| staff | branch | ["view","edit","delete"] | {"create":true,"edit":true,"delete":true,"export":false} | - |

#### C10.2 Appointment form schema

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/appointments/form`

- Screens: Appointments, Add Appointment
- Permission: `appointments.update` · Roles: A (all), M (branch), S (branch)

Query: `id` (optional: record id when editing)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "fields": [
      {
        "key": "name",
        "label": "Name",
        "type": "text",
        "required": true,
        "placeholder": "",
        "validation": {
          "rules": [
            "required",
            "max 120 chars"
          ]
        }
      },
      {
        "key": "phone",
        "label": "Phone",
        "type": "phone",
        "required": true,
        "placeholder": "",
        "validation": {
          "rules": [
            "required",
            "10 digit number"
          ]
        }
      },
      {
        "key": "date",
        "label": "Date",
        "type": "date",
        "required": true,
        "placeholder": "",
        "validation": {
          "rules": [
            "required",
            "date YYYY-MM-DD"
          ]
        }
      },
      {
        "key": "time",
        "label": "Time",
        "type": "text",
        "required": true,
        "placeholder": "",
        "validation": {
          "rules": [
            "required"
          ]
        }
      },
      {
        "key": "branch",
        "label": "Branch",
        "type": "text",
        "required": true,
        "placeholder": "",
        "validation": {
          "rules": [
            "required"
          ]
        }
      },
      {
        "key": "doctor",
        "label": "Doctor",
        "type": "text",
        "required": true,
        "placeholder": "",
        "validation": {
          "rules": [
            "required"
          ]
        }
      },
      {
        "key": "treatment",
        "label": "Treatment",
        "type": "text",
        "required": false,
        "placeholder": "",
        "validation": {
          "rules": []
        }
      },
      {
        "key": "status",
        "label": "Status",
        "type": "select",
        "required": false,
        "placeholder": "",
        "options": [
          {
            "value": "scheduled",
            "label": "Scheduled"
          },
          {
            "value": "consultation",
            "label": "Consultation"
          },
          {
            "value": "awaitingTerms",
            "label": "AwaitingTerms"
          },
          {
            "value": "converted",
            "label": "Converted"
          },
          {
            "value": "cancelled",
            "label": "Cancelled"
          }
        ],
        "validation": {
          "rules": [
            "one of: scheduled, consultation, awaitingTerms, converted, cancelled"
          ]
        }
      }
    ],
    "values": {
      "id": "ap-31",
      "name": "Karthik Raj",
      "phone": "9765432109",
      "email": "karthik@example.com",
      "gender": "male",
      "age": "29",
      "address": "Anna Nagar, Chennai",
      "pincode": "600040",
      "source": "Walk-in",
      "date": "2026-12-08",
      "time": "11:30",
      "branch": "Chennai Renew +",
      "doctor": "Dr. Raja",
      "notes": "",
      "treatment": "Hair consultation",
      "amount": 1500,
      "payment": "pending",
      "status": "scheduled"
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"appointments.update"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

#### C10.3 View Appointment

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/appointments/{id}`

- Screens: Appointments, Add Appointment
- Permission: `appointments.view` · Roles: A (all), M (branch), S (branch)

Path: `id` (Appointment id)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "item": {
      "id": "ap-31",
      "name": "Karthik Raj",
      "phone": "9765432109",
      "email": "karthik@example.com",
      "gender": "male",
      "age": "29",
      "address": "Anna Nagar, Chennai",
      "pincode": "600040",
      "source": "Walk-in",
      "date": "2026-12-08",
      "time": "11:30",
      "branch": "Chennai Renew +",
      "doctor": "Dr. Raja",
      "notes": "",
      "treatment": "Hair consultation",
      "amount": 1500,
      "payment": "pending",
      "status": "scheduled",
      "actions": [
        "view",
        "edit",
        "delete"
      ]
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"appointments.view"}`
- **404** `{"success":false,"code":"NOT_FOUND","message":"Record not found.","data":null,"errors":null}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | all | ["view","edit","delete"] | - | - |
| manager | branch | ["view","edit","delete"] | - | - |
| staff | branch | ["view","edit","delete"] | - | - |

#### C10.4 Create Appointment

`POST https://crm.renewhairandskincare.com/api/employee/{role_id}/appointments`

- Screens: Appointments, Add Appointment
- Permission: `appointments.create` · Roles: A (all), M (branch), S (branch)

| Body field | Type | Required | Rules |
|---|---|---|---|
| `name` | string | yes | required; max 120 chars |
| `phone` | string | yes | required; 10 digit number |
| `date` | date | yes | required; date YYYY-MM-DD |
| `time` | string | yes | required |
| `branch` | string | yes | required |
| `doctor` | string | yes | required |
| `treatment` | string | no | Visit purpose |

Request body:
```json
{
  "name": "Karthik Raj",
  "phone": "9765432109",
  "date": "2026-12-08",
  "time": "11:30",
  "branch": "Chennai Renew +",
  "doctor": "Dr. Raja",
  "treatment": "Hair consultation"
}
```

Response 201:
```json
{
  "success": true,
  "code": "CREATED",
  "message": "Created",
  "data": {
    "item": {
      "id": "ap-31",
      "name": "Karthik Raj",
      "phone": "9765432109",
      "email": "karthik@example.com",
      "gender": "male",
      "age": "29",
      "address": "Anna Nagar, Chennai",
      "pincode": "600040",
      "source": "Walk-in",
      "date": "2026-12-08",
      "time": "11:30",
      "branch": "Chennai Renew +",
      "doctor": "Dr. Raja",
      "notes": "",
      "treatment": "Hair consultation",
      "amount": 1500,
      "payment": "pending",
      "status": "scheduled",
      "actions": [
        "view",
        "edit",
        "delete"
      ]
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"appointments.create"}`
- **422** `{"success":false,"code":"VALIDATION_ERROR","message":"Please fix the highlighted fields.","data":null,"errors":{"name":["Name is required."],"phone":["Enter a 10 digit number."]}}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

#### C10.5 Update Appointment

`PUT https://crm.renewhairandskincare.com/api/employee/{role_id}/appointments/{id}`

- Screens: Appointments, Add Appointment
- Permission: `appointments.update` · Roles: A (all), M (branch), S (branch)

Path: `id` (Appointment id)

| Body field | Type | Required | Rules |
|---|---|---|---|
| `name` | string | no | max 120 chars |
| `phone` | string | no | 10 digit number |
| `date` | date | no | date YYYY-MM-DD |
| `time` | string | no | 24h HH:mm |
| `branch` | string | no | Branch |
| `doctor` | string | no | Doctor name |
| `treatment` | string | no | Visit purpose |
| `status` | "scheduled"\|"consultation"\|"awaitingTerms"\|"converted"\|"cancelled" | no | one of: scheduled, consultation, awaitingTerms, converted, cancelled |

Request body:
```json
{
  "status": "consultation"
}
```

Response 200:
```json
{
  "success": true,
  "code": "UPDATED",
  "message": "Updated",
  "data": {
    "item": {
      "id": "ap-31",
      "name": "Karthik Raj",
      "phone": "9765432109",
      "email": "karthik@example.com",
      "gender": "male",
      "age": "29",
      "address": "Anna Nagar, Chennai",
      "pincode": "600040",
      "source": "Walk-in",
      "date": "2026-12-08",
      "time": "11:30",
      "branch": "Chennai Renew +",
      "doctor": "Dr. Raja",
      "notes": "",
      "treatment": "Hair consultation",
      "amount": 1500,
      "payment": "pending",
      "status": "scheduled",
      "actions": [
        "view",
        "edit",
        "delete"
      ]
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"appointments.update"}`
- **404** `{"success":false,"code":"NOT_FOUND","message":"Record not found.","data":null,"errors":null}`
- **422** `{"success":false,"code":"VALIDATION_ERROR","message":"Please fix the highlighted fields.","data":null,"errors":{"phone":["Enter a 10 digit number."]}}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

#### C10.6 Delete Appointment

`DELETE https://crm.renewhairandskincare.com/api/employee/{role_id}/appointments/{id}`

- Screens: Appointments, Add Appointment
- Permission: `appointments.delete` · Roles: A (all), M (branch), S (branch)
- Note: Cancels the appointment (soft delete, status = cancelled).

Path: `id` (Appointment id)

Response 200:
```json
{
  "success": true,
  "code": "DELETED",
  "message": "Deleted",
  "data": {
    "id": "ap-31",
    "deleted": true
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"appointments.delete"}`
- **404** `{"success":false,"code":"NOT_FOUND","message":"Record not found.","data":null,"errors":null}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

---

### C11. Customers

| Method | Path | Name | Permission | Roles (scope) |
|---|---|---|---|---|
| GET | `/{r}/customers` | List Customers | `customers.list` | A (all), M (branch), S (branch) |
| GET | `/{r}/customers/{id}` | View Customer | `customers.view` | A (all), M (branch), S (branch) |
| POST | `/{r}/customers/{id}/treatments` | Start treatment (bill) | `customers.create` | A (all), M (branch), S (branch) |

`{r}` = `{role_id}`. Roles: A Admin · M Manager · H HR · T Telecaller · S Staff.

#### C11.1 List Customers

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/customers`

- Screens: Customers
- Permission: `customers.list` · Roles: A (all), M (branch), S (branch)

Query: `page` (number (default 1)), `per_page` (number (default 20, max 100)), `search` (string), `sort` (string (field name, e.g. created_at)), `order` (asc\|desc (default desc)), `segment` (new\|regular\|vip), `status` (active\|inactive), `payment` (paid\|partial\|unpaid), `date` (all\|week\|month\|older), `branch` (string)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "items": [
      {
        "id": "c-12",
        "name": "Kowsika",
        "phone": "7010247721",
        "email": "kowsika@example.com",
        "gender": "female",
        "age": 31,
        "address": "RS Puram, Coimbatore",
        "pincode": "641002",
        "branch": "Madurai Renew +",
        "segment": "regular",
        "preferred_service": "Hair treatment",
        "joined": "2026-10-02",
        "visits": 6,
        "last_visit": "2026-12-04",
        "total_amount": 24000,
        "balance_amount": 6000,
        "status": "active",
        "treatment": {
          "name": "PRP Hair Therapy",
          "paid": 18000,
          "total": 24000,
          "sittings": [
            {
              "no": 1,
              "date": "2026-11-20",
              "time": "11:00 AM",
              "status": "completed",
              "doctor": "Dr. Raja"
            },
            {
              "no": 2,
              "date": "2026-12-11",
              "time": "11:00 AM",
              "status": "upcoming"
            }
          ]
        },
        "actions": [
          "view",
          "treatments"
        ]
      }
    ],
    "stats": [
      {
        "key": "total",
        "label": "Customers",
        "value": 37,
        "icon": "users",
        "tone": "blue",
        "filled": true
      },
      {
        "key": "new_this_month",
        "label": "New this month",
        "value": 12,
        "icon": "plus",
        "tone": "green",
        "filled": true
      },
      {
        "key": "returning",
        "label": "Returning",
        "value": 9,
        "icon": "refresh",
        "tone": "purple",
        "filled": true
      },
      {
        "key": "balance_due",
        "label": "Balance due",
        "value": 4,
        "icon": "wallet",
        "tone": "amber",
        "filled": true
      }
    ],
    "filters": [
      {
        "key": "segment",
        "label": "Segment",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All segment"
          },
          {
            "value": "new",
            "label": "New",
            "count": 12
          },
          {
            "value": "regular",
            "label": "Regular",
            "count": 7
          },
          {
            "value": "vip",
            "label": "Vip",
            "count": 3
          }
        ]
      },
      {
        "key": "status",
        "label": "Status",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All status"
          },
          {
            "value": "active",
            "label": "Active",
            "count": 12
          },
          {
            "value": "inactive",
            "label": "Inactive",
            "count": 7
          }
        ]
      },
      {
        "key": "payment",
        "label": "Payment",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All payment"
          },
          {
            "value": "paid",
            "label": "Paid",
            "count": 12
          },
          {
            "value": "partial",
            "label": "Partial",
            "count": 7
          },
          {
            "value": "unpaid",
            "label": "Unpaid",
            "count": 3
          }
        ]
      },
      {
        "key": "date",
        "label": "Date",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All date"
          },
          {
            "value": "all",
            "label": "All",
            "count": 12
          },
          {
            "value": "week",
            "label": "Week",
            "count": 7
          },
          {
            "value": "month",
            "label": "Month",
            "count": 3
          },
          {
            "value": "older",
            "label": "Older",
            "count": 1
          }
        ]
      },
      {
        "key": "branch",
        "label": "Branch",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All branches"
          }
        ],
        "note": "options are loaded from the server"
      }
    ],
    "tabs": [],
    "capabilities": {
      "create": false,
      "edit": false,
      "delete": false,
      "export": false
    }
  },
  "meta": {
    "pagination": {
      "page": 1,
      "per_page": 20,
      "total": 37,
      "total_pages": 2,
      "has_more": true
    }
  },
  "errors": null
}
```

Search + filter + sort + page: `GET https://crm.renewhairandskincare.com/api/employee/{role_id}/customers?search=a&segment=new&sort=created_at&order=desc&page=1&per_page=10` → same shape, `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 10,
    "total": 1,
    "total_pages": 1,
    "has_more": false
  }
}
```

Empty list: `items: []` and `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 20,
    "total": 0,
    "total_pages": 0,
    "has_more": false
  }
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"customers.list"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | all | ["view","treatments"] | {"create":false,"edit":false,"delete":false,"export":false} | - |
| manager | branch | ["view","treatments"] | {"create":false,"edit":false,"delete":false,"export":false} | - |
| staff | branch | ["view","treatments"] | {"create":false,"edit":false,"delete":false,"export":false} | - |

#### C11.2 View Customer

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/customers/{id}`

- Screens: Customers
- Permission: `customers.view` · Roles: A (all), M (branch), S (branch)

Path: `id` (Customer id)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "item": {
      "id": "c-12",
      "name": "Kowsika",
      "phone": "7010247721",
      "email": "kowsika@example.com",
      "gender": "female",
      "age": 31,
      "address": "RS Puram, Coimbatore",
      "pincode": "641002",
      "branch": "Madurai Renew +",
      "segment": "regular",
      "preferred_service": "Hair treatment",
      "joined": "2026-10-02",
      "visits": 6,
      "last_visit": "2026-12-04",
      "total_amount": 24000,
      "balance_amount": 6000,
      "status": "active",
      "treatment": {
        "name": "PRP Hair Therapy",
        "paid": 18000,
        "total": 24000,
        "sittings": [
          {
            "no": 1,
            "date": "2026-11-20",
            "time": "11:00 AM",
            "status": "completed",
            "doctor": "Dr. Raja"
          },
          {
            "no": 2,
            "date": "2026-12-11",
            "time": "11:00 AM",
            "status": "upcoming"
          }
        ]
      },
      "actions": [
        "view",
        "treatments"
      ]
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"customers.view"}`
- **404** `{"success":false,"code":"NOT_FOUND","message":"Record not found.","data":null,"errors":null}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | all | ["view","treatments"] | - | - |
| manager | branch | ["view","treatments"] | - | - |
| staff | branch | ["view","treatments"] | - | - |

#### C11.3 Start treatment (bill)

`POST https://crm.renewhairandskincare.com/api/employee/{role_id}/customers/{id}/treatments`

- Screens: Add Treatment
- Permission: `customers.create` · Roles: A (all), M (branch), S (branch)

Path: `id` (Customer id)

| Body field | Type | Required | Rules |
|---|---|---|---|
| `treatment` | string | yes | required |
| `sittings` | number | yes | required; number >= 0 |
| `amount` | number | yes | required; number >= 0 |
| `paid` | number | yes | required; number >= 0 |

Request body:
```json
{
  "treatment": "PRP Hair Therapy",
  "sittings": 4,
  "amount": 24000,
  "paid": 6000
}
```

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "Done",
  "data": {
    "item": {
      "id": "c-12",
      "name": "Kowsika",
      "phone": "7010247721",
      "email": "kowsika@example.com",
      "gender": "female",
      "age": 31,
      "address": "RS Puram, Coimbatore",
      "pincode": "641002",
      "branch": "Madurai Renew +",
      "segment": "regular",
      "preferred_service": "Hair treatment",
      "joined": "2026-10-02",
      "visits": 6,
      "last_visit": "2026-12-04",
      "total_amount": 24000,
      "balance_amount": 6000,
      "status": "active",
      "treatment": {
        "name": "PRP Hair Therapy",
        "paid": 18000,
        "total": 24000,
        "sittings": [
          {
            "no": 1,
            "date": "2026-11-20",
            "time": "11:00 AM",
            "status": "completed",
            "doctor": "Dr. Raja"
          },
          {
            "no": 2,
            "date": "2026-12-11",
            "time": "11:00 AM",
            "status": "upcoming"
          }
        ]
      },
      "actions": [
        "view",
        "treatments"
      ]
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"customers.create"}`
- **404** `{"success":false,"code":"NOT_FOUND","message":"Record not found.","data":null,"errors":null}`
- **422** `{"success":false,"code":"VALIDATION_ERROR","message":"Please fix the highlighted fields.","data":null,"errors":{"treatment":["Treatment is required."],"sittings":["Sittings is required."]}}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

---

### C12. HR - Employees

| Method | Path | Name | Permission | Roles (scope) |
|---|---|---|---|---|
| GET | `/{r}/hr/employees` | List Employees | `hr.employees.list` | A (all), H (hr) |
| GET | `/{r}/hr/employees/{id}` | View Employee | `hr.employees.view` | A (all), H (hr) |
| GET | `/{r}/hr/employees/{id}/profile` | Employee profile + salary | `hr.employees.view` | A (all), H (hr) |
| GET | `/{r}/hr/employees/{id}/attendance` | Employee attendance | `hr.attendance.view` | A (all), H (hr) |
| GET | `/{r}/hr/employees/{id}/payslips` | Employee payslips | `hr.payroll.view` | A (all), H (hr) |
| GET | `/{r}/hr/employees/{id}/leaves` | Employee leaves + balances | `hr.leave.view` | A (all), H (hr) |
| GET | `/{r}/hr/employees/{id}/appraisals` | Employee appraisals + bonuses | `hr.appraisals.view` | A (all), H (hr) |
| GET | `/{r}/hr/employees/{id}/tasks` | Employee tasks | `hr.tasks.view` | A (all), H (hr) |

`{r}` = `{role_id}`. Roles: A Admin · M Manager · H HR · T Telecaller · S Staff.

#### C12.1 List Employees

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/employees`

- Screens: HR Management - Employees
- Permission: `hr.employees.list` · Roles: A (all), H (hr)

Query: `page` (number (default 1)), `per_page` (number (default 20, max 100)), `search` (string), `sort` (string (field name, e.g. created_at)), `order` (asc\|desc (default desc)), `status` (Active\|Onboarding\|On Notice), `branch` (string), `department` (string), `designation` (string)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "items": [
      {
        "id": "2",
        "code": "RNG-EMP-1008",
        "name": "Raja sathyavan.S",
        "designation": "Doctor",
        "department": "Operations",
        "branch": "Renew Madurai",
        "mobile": "8526707525",
        "joined": "2026-12-01",
        "monthly_gross": 18000,
        "annual_ctc": 235980,
        "status": "Onboarding",
        "actions": [
          "view"
        ]
      }
    ],
    "stats": [
      {
        "key": "total",
        "label": "Employees",
        "value": 37,
        "icon": "users",
        "tone": "blue",
        "filled": true
      },
      {
        "key": "active",
        "label": "Active",
        "value": 12,
        "icon": "check",
        "tone": "green",
        "filled": true
      },
      {
        "key": "onboarding",
        "label": "Onboarding",
        "value": 9,
        "icon": "plus",
        "tone": "amber",
        "filled": true
      },
      {
        "key": "on_notice",
        "label": "On notice",
        "value": 4,
        "icon": "alert",
        "tone": "red",
        "filled": true
      }
    ],
    "filters": [
      {
        "key": "status",
        "label": "Status",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All status"
          },
          {
            "value": "Active",
            "label": "Active",
            "count": 12
          },
          {
            "value": "Onboarding",
            "label": "Onboarding",
            "count": 7
          },
          {
            "value": "On Notice",
            "label": "On Notice",
            "count": 3
          }
        ]
      },
      {
        "key": "branch",
        "label": "Branch",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All branches"
          }
        ],
        "note": "options are loaded from the server"
      },
      {
        "key": "department",
        "label": "Department",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All departments"
          }
        ],
        "note": "options are loaded from the server"
      },
      {
        "key": "designation",
        "label": "Designation",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All designations"
          }
        ],
        "note": "options are loaded from the server"
      }
    ],
    "tabs": [
      {
        "key": "employees",
        "label": "Employees",
        "count": 37
      },
      {
        "key": "attendance",
        "label": "Attendance",
        "count": 12
      },
      {
        "key": "leave",
        "label": "Leave & Permission",
        "count": 9
      },
      {
        "key": "recruitment",
        "label": "Recruitment",
        "count": 4
      },
      {
        "key": "payroll",
        "label": "Payroll",
        "count": 3
      },
      {
        "key": "appraisals",
        "label": "Appraisals & Bonus",
        "count": 2
      },
      {
        "key": "tasks",
        "label": "Tasks & Tracking",
        "count": 1
      }
    ],
    "capabilities": {
      "create": false,
      "edit": false,
      "delete": false,
      "export": false
    }
  },
  "meta": {
    "pagination": {
      "page": 1,
      "per_page": 20,
      "total": 37,
      "total_pages": 2,
      "has_more": true
    }
  },
  "errors": null
}
```

Search + filter + sort + page: `GET https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/employees?search=a&status=Active&sort=created_at&order=desc&page=1&per_page=10` → same shape, `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 10,
    "total": 1,
    "total_pages": 1,
    "has_more": false
  }
}
```

Empty list: `items: []` and `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 20,
    "total": 0,
    "total_pages": 0,
    "has_more": false
  }
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"hr.employees.list"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | all | ["view"] | {"create":false,"edit":false,"delete":false,"export":false} | - |
| hr | hr | ["view"] | {"create":false,"edit":false,"delete":false,"export":false} | - |

#### C12.2 View Employee

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/employees/{id}`

- Screens: HR Management - Employees
- Permission: `hr.employees.view` · Roles: A (all), H (hr)

Path: `id` (Employee id)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "item": {
      "id": "2",
      "code": "RNG-EMP-1008",
      "name": "Raja sathyavan.S",
      "designation": "Doctor",
      "department": "Operations",
      "branch": "Renew Madurai",
      "mobile": "8526707525",
      "joined": "2026-12-01",
      "monthly_gross": 18000,
      "annual_ctc": 235980,
      "status": "Onboarding",
      "actions": [
        "view"
      ]
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"hr.employees.view"}`
- **404** `{"success":false,"code":"NOT_FOUND","message":"Record not found.","data":null,"errors":null}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | all | ["view"] | - | - |
| hr | hr | ["view"] | - | - |

#### C12.3 Employee profile + salary

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/employees/{id}/profile`

- Screens: Employee Detail - Profile / Salary
- Permission: `hr.employees.view` · Roles: A (all), H (hr)

Path: `id` (Employee id)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "item": {
      "gender": "Male",
      "dob": "1996-04-12",
      "blood_group": "B+",
      "secondary_mobile": "9000011111",
      "email": "raja@renew.com",
      "emergency": "Mother - 9000022222",
      "address": "Madurai",
      "employment_type": "Full time",
      "reporting_to": "Thirumurugan",
      "referral": {
        "source": "Employee",
        "referred_by": "Varnalakshmi",
        "referrer_mobile": "8656565656"
      },
      "statutory": {
        "pan": "ABCDE****F",
        "aadhaar": "XXXX XXXX 4321",
        "uan": "1012345678",
        "bank": "HDFC Bank",
        "account_no": "XXXXXX7890",
        "ifsc": "HDFC0001234"
      },
      "kyc": [
        {
          "name": "Aadhaar.pdf",
          "size": "1.2 MB"
        }
      ],
      "salary": [
        {
          "label": "Basic",
          "monthly": 9000,
          "kind": "earning"
        },
        {
          "label": "HRA",
          "monthly": 3600,
          "kind": "earning"
        },
        {
          "label": "PF",
          "monthly": 1080,
          "kind": "deduction"
        }
      ],
      "actions": [
        "view"
      ]
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"hr.employees.view"}`
- **404** `{"success":false,"code":"NOT_FOUND","message":"Record not found.","data":null,"errors":null}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | all | ["view"] | - | - |
| hr | hr | ["view"] | - | - |

#### C12.4 Employee attendance

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/employees/{id}/attendance`

- Screens: Employee Detail - Attendance
- Permission: `hr.attendance.view` · Roles: A (all), H (hr)

Path: `id` (Employee id)

Query: `from` (date), `to` (date), `page` (number), `per_page` (number)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "items": [
      {
        "date": "2026-12-07",
        "day": "Mon",
        "dd": "07",
        "check_in": "09:42",
        "check_out": "18:10",
        "hours": "8h 28m",
        "status": "Present",
        "remarks": "",
        "actions": []
      }
    ],
    "stats": [
      {
        "key": "total",
        "label": "Employees",
        "value": 37,
        "icon": "users",
        "tone": "blue",
        "filled": true
      },
      {
        "key": "active",
        "label": "Active",
        "value": 12,
        "icon": "check",
        "tone": "green",
        "filled": true
      },
      {
        "key": "onboarding",
        "label": "Onboarding",
        "value": 9,
        "icon": "plus",
        "tone": "amber",
        "filled": true
      },
      {
        "key": "on_notice",
        "label": "On notice",
        "value": 4,
        "icon": "alert",
        "tone": "red",
        "filled": true
      }
    ],
    "filters": [
      {
        "key": "from",
        "label": "From",
        "type": "date",
        "value": ""
      },
      {
        "key": "to",
        "label": "To",
        "type": "date",
        "value": ""
      }
    ],
    "tabs": [
      {
        "key": "employees",
        "label": "Employees",
        "count": 37
      },
      {
        "key": "attendance",
        "label": "Attendance",
        "count": 12
      },
      {
        "key": "leave",
        "label": "Leave & Permission",
        "count": 9
      },
      {
        "key": "recruitment",
        "label": "Recruitment",
        "count": 4
      },
      {
        "key": "payroll",
        "label": "Payroll",
        "count": 3
      },
      {
        "key": "appraisals",
        "label": "Appraisals & Bonus",
        "count": 2
      },
      {
        "key": "tasks",
        "label": "Tasks & Tracking",
        "count": 1
      }
    ],
    "capabilities": {
      "create": false,
      "edit": false,
      "delete": false,
      "export": false
    }
  },
  "meta": {
    "pagination": {
      "page": 1,
      "per_page": 20,
      "total": 37,
      "total_pages": 2,
      "has_more": true
    }
  },
  "errors": null
}
```

Search + filter + sort + page: `GET https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/employees/{id}/attendance?search=a&from=value&sort=created_at&order=desc&page=1&per_page=10` → same shape, `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 10,
    "total": 1,
    "total_pages": 1,
    "has_more": false
  }
}
```

Empty list: `items: []` and `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 20,
    "total": 0,
    "total_pages": 0,
    "has_more": false
  }
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"hr.attendance.view"}`
- **404** `{"success":false,"code":"NOT_FOUND","message":"Record not found.","data":null,"errors":null}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | all | [] | {"create":false,"edit":false,"delete":false,"export":false} | - |
| hr | hr | [] | {"create":false,"edit":false,"delete":false,"export":false} | - |

#### C12.5 Employee payslips

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/employees/{id}/payslips`

- Screens: Employee Detail - Payslips
- Permission: `hr.payroll.view` · Roles: A (all), H (hr)

Path: `id` (Employee id)

Query: `year` (number)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "items": [
      {
        "id": "ps-1",
        "month": "Nov 2026",
        "paid_days": 30,
        "gross": 18000,
        "deductions": 1980,
        "net": 16020,
        "status": "Paid",
        "actions": []
      }
    ],
    "stats": [
      {
        "key": "total",
        "label": "Employees",
        "value": 37,
        "icon": "users",
        "tone": "blue",
        "filled": true
      },
      {
        "key": "active",
        "label": "Active",
        "value": 12,
        "icon": "check",
        "tone": "green",
        "filled": true
      },
      {
        "key": "onboarding",
        "label": "Onboarding",
        "value": 9,
        "icon": "plus",
        "tone": "amber",
        "filled": true
      },
      {
        "key": "on_notice",
        "label": "On notice",
        "value": 4,
        "icon": "alert",
        "tone": "red",
        "filled": true
      }
    ],
    "filters": [
      {
        "key": "year",
        "label": "Year",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All years"
          }
        ],
        "note": "options are loaded from the server"
      }
    ],
    "tabs": [
      {
        "key": "employees",
        "label": "Employees",
        "count": 37
      },
      {
        "key": "attendance",
        "label": "Attendance",
        "count": 12
      },
      {
        "key": "leave",
        "label": "Leave & Permission",
        "count": 9
      },
      {
        "key": "recruitment",
        "label": "Recruitment",
        "count": 4
      },
      {
        "key": "payroll",
        "label": "Payroll",
        "count": 3
      },
      {
        "key": "appraisals",
        "label": "Appraisals & Bonus",
        "count": 2
      },
      {
        "key": "tasks",
        "label": "Tasks & Tracking",
        "count": 1
      }
    ],
    "capabilities": {
      "create": false,
      "edit": false,
      "delete": false,
      "export": false
    }
  },
  "meta": {
    "pagination": {
      "page": 1,
      "per_page": 20,
      "total": 37,
      "total_pages": 2,
      "has_more": true
    }
  },
  "errors": null
}
```

Search + filter + sort + page: `GET https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/employees/{id}/payslips?search=a&year=value&sort=created_at&order=desc&page=1&per_page=10` → same shape, `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 10,
    "total": 1,
    "total_pages": 1,
    "has_more": false
  }
}
```

Empty list: `items: []` and `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 20,
    "total": 0,
    "total_pages": 0,
    "has_more": false
  }
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"hr.payroll.view"}`
- **404** `{"success":false,"code":"NOT_FOUND","message":"Record not found.","data":null,"errors":null}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | all | [] | {"create":false,"edit":false,"delete":false,"export":false} | - |
| hr | hr | [] | {"create":false,"edit":false,"delete":false,"export":false} | - |

#### C12.6 Employee leaves + balances

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/employees/{id}/leaves`

- Screens: Employee Detail - Leave
- Permission: `hr.leave.view` · Roles: A (all), H (hr)

Path: `id` (Employee id)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "items": [
      {
        "id": "r2",
        "req_no": "LV-2026-0008",
        "employee_id": "4",
        "kind": "Leave",
        "type": "Casual Leave",
        "from": "2026-12-12",
        "to": "2026-12-13",
        "duration": "2 days",
        "reason": "Family function",
        "status": "Pending",
        "actions": [
          "approve",
          "reject"
        ]
      }
    ],
    "balances": [
      {
        "label": "Casual Leave",
        "used": 1,
        "total": 12
      }
    ],
    "stats": [
      {
        "key": "total",
        "label": "Employees",
        "value": 37,
        "icon": "users",
        "tone": "blue",
        "filled": true
      },
      {
        "key": "active",
        "label": "Active",
        "value": 12,
        "icon": "check",
        "tone": "green",
        "filled": true
      },
      {
        "key": "onboarding",
        "label": "Onboarding",
        "value": 9,
        "icon": "plus",
        "tone": "amber",
        "filled": true
      },
      {
        "key": "on_notice",
        "label": "On notice",
        "value": 4,
        "icon": "alert",
        "tone": "red",
        "filled": true
      }
    ],
    "filters": [],
    "tabs": [
      {
        "key": "employees",
        "label": "Employees",
        "count": 37
      },
      {
        "key": "attendance",
        "label": "Attendance",
        "count": 12
      },
      {
        "key": "leave",
        "label": "Leave & Permission",
        "count": 9
      },
      {
        "key": "recruitment",
        "label": "Recruitment",
        "count": 4
      },
      {
        "key": "payroll",
        "label": "Payroll",
        "count": 3
      },
      {
        "key": "appraisals",
        "label": "Appraisals & Bonus",
        "count": 2
      },
      {
        "key": "tasks",
        "label": "Tasks & Tracking",
        "count": 1
      }
    ],
    "capabilities": {
      "create": false,
      "edit": false,
      "delete": false,
      "export": false
    }
  },
  "meta": {
    "pagination": {
      "page": 1,
      "per_page": 20,
      "total": 37,
      "total_pages": 2,
      "has_more": true
    }
  },
  "errors": null
}
```

Search + filter + sort + page: `GET https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/employees/{id}/leaves?search=a&sort=created_at&order=desc&page=1&per_page=10` → same shape, `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 10,
    "total": 1,
    "total_pages": 1,
    "has_more": false
  }
}
```

Empty list: `items: []` and `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 20,
    "total": 0,
    "total_pages": 0,
    "has_more": false
  }
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"hr.leave.view"}`
- **404** `{"success":false,"code":"NOT_FOUND","message":"Record not found.","data":null,"errors":null}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | all | ["approve","reject"] | {"create":false,"edit":false,"delete":false,"export":false} | - |
| hr | hr | ["approve","reject"] | {"create":false,"edit":false,"delete":false,"export":false} | - |

#### C12.7 Employee appraisals + bonuses

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/employees/{id}/appraisals`

- Screens: Employee Detail - Appraisals
- Permission: `hr.appraisals.view` · Roles: A (all), H (hr)

Path: `id` (Employee id)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "items": [
      {
        "id": "ap2",
        "employee_id": "2",
        "cycle": "Annual 2026",
        "rating": 5,
        "kpi": 94,
        "increment_pct": 15,
        "effective": "2027-01-01",
        "status": "Approved",
        "actions": [
          "approve",
          "release"
        ]
      }
    ],
    "bonuses": [
      {
        "id": "b1",
        "employee_id": "1",
        "type": "Joining Bonus",
        "reason": "Welcome bonus",
        "pay_month": "Dec 2026",
        "amount": 5000,
        "status": "Approved"
      }
    ],
    "stats": [
      {
        "key": "total",
        "label": "Employees",
        "value": 37,
        "icon": "users",
        "tone": "blue",
        "filled": true
      },
      {
        "key": "active",
        "label": "Active",
        "value": 12,
        "icon": "check",
        "tone": "green",
        "filled": true
      },
      {
        "key": "onboarding",
        "label": "Onboarding",
        "value": 9,
        "icon": "plus",
        "tone": "amber",
        "filled": true
      },
      {
        "key": "on_notice",
        "label": "On notice",
        "value": 4,
        "icon": "alert",
        "tone": "red",
        "filled": true
      }
    ],
    "filters": [],
    "tabs": [
      {
        "key": "employees",
        "label": "Employees",
        "count": 37
      },
      {
        "key": "attendance",
        "label": "Attendance",
        "count": 12
      },
      {
        "key": "leave",
        "label": "Leave & Permission",
        "count": 9
      },
      {
        "key": "recruitment",
        "label": "Recruitment",
        "count": 4
      },
      {
        "key": "payroll",
        "label": "Payroll",
        "count": 3
      },
      {
        "key": "appraisals",
        "label": "Appraisals & Bonus",
        "count": 2
      },
      {
        "key": "tasks",
        "label": "Tasks & Tracking",
        "count": 1
      }
    ],
    "capabilities": {
      "create": false,
      "edit": false,
      "delete": false,
      "export": false
    }
  },
  "meta": {
    "pagination": {
      "page": 1,
      "per_page": 20,
      "total": 37,
      "total_pages": 2,
      "has_more": true
    }
  },
  "errors": null
}
```

Search + filter + sort + page: `GET https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/employees/{id}/appraisals?search=a&sort=created_at&order=desc&page=1&per_page=10` → same shape, `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 10,
    "total": 1,
    "total_pages": 1,
    "has_more": false
  }
}
```

Empty list: `items: []` and `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 20,
    "total": 0,
    "total_pages": 0,
    "has_more": false
  }
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"hr.appraisals.view"}`
- **404** `{"success":false,"code":"NOT_FOUND","message":"Record not found.","data":null,"errors":null}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | all | ["approve","release"] | {"create":false,"edit":false,"delete":false,"export":false} | - |
| hr | hr | ["release"] | {"create":false,"edit":false,"delete":false,"export":false} | - |

#### C12.8 Employee tasks

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/employees/{id}/tasks`

- Screens: Employee Detail - Tasks
- Permission: `hr.tasks.view` · Roles: A (all), H (hr)

Path: `id` (Employee id)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "items": [
      {
        "id": "t2",
        "title": "Clinic safety induction",
        "branch": "Renew Madurai",
        "due": "2026-12-10",
        "status": "In progress",
        "progress": 60,
        "metric": "3 / 5 modules",
        "actions": []
      }
    ],
    "stats": [
      {
        "key": "total",
        "label": "Employees",
        "value": 37,
        "icon": "users",
        "tone": "blue",
        "filled": true
      },
      {
        "key": "active",
        "label": "Active",
        "value": 12,
        "icon": "check",
        "tone": "green",
        "filled": true
      },
      {
        "key": "onboarding",
        "label": "Onboarding",
        "value": 9,
        "icon": "plus",
        "tone": "amber",
        "filled": true
      },
      {
        "key": "on_notice",
        "label": "On notice",
        "value": 4,
        "icon": "alert",
        "tone": "red",
        "filled": true
      }
    ],
    "filters": [],
    "tabs": [
      {
        "key": "employees",
        "label": "Employees",
        "count": 37
      },
      {
        "key": "attendance",
        "label": "Attendance",
        "count": 12
      },
      {
        "key": "leave",
        "label": "Leave & Permission",
        "count": 9
      },
      {
        "key": "recruitment",
        "label": "Recruitment",
        "count": 4
      },
      {
        "key": "payroll",
        "label": "Payroll",
        "count": 3
      },
      {
        "key": "appraisals",
        "label": "Appraisals & Bonus",
        "count": 2
      },
      {
        "key": "tasks",
        "label": "Tasks & Tracking",
        "count": 1
      }
    ],
    "capabilities": {
      "create": false,
      "edit": false,
      "delete": false,
      "export": false
    }
  },
  "meta": {
    "pagination": {
      "page": 1,
      "per_page": 20,
      "total": 37,
      "total_pages": 2,
      "has_more": true
    }
  },
  "errors": null
}
```

Search + filter + sort + page: `GET https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/employees/{id}/tasks?search=a&sort=created_at&order=desc&page=1&per_page=10` → same shape, `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 10,
    "total": 1,
    "total_pages": 1,
    "has_more": false
  }
}
```

Empty list: `items: []` and `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 20,
    "total": 0,
    "total_pages": 0,
    "has_more": false
  }
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"hr.tasks.view"}`
- **404** `{"success":false,"code":"NOT_FOUND","message":"Record not found.","data":null,"errors":null}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | all | [] | {"create":false,"edit":false,"delete":false,"export":false} | - |
| hr | hr | [] | {"create":false,"edit":false,"delete":false,"export":false} | - |

---

### C13. HR - Attendance

| Method | Path | Name | Permission | Roles (scope) |
|---|---|---|---|---|
| GET | `/{r}/hr/attendance` | Team attendance for a day | `hr.attendance.list` | A (all), M (branch), H (hr) |

`{r}` = `{role_id}`. Roles: A Admin · M Manager · H HR · T Telecaller · S Staff.

#### C13.1 Team attendance for a day

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/attendance`

- Screens: HR Management - Attendance, Dashboard team attendance
- Permission: `hr.attendance.list` · Roles: A (all), M (branch), H (hr)
- Note: Manager gets this only for the dashboard team widget (own branch). The HR Management screen itself is admin + hr.

Query: `page` (number (default 1)), `per_page` (number (default 20, max 100)), `search` (string), `sort` (string (field name, e.g. created_at)), `order` (asc\|desc (default desc)), `date` (date (default today)), `status` (Present\|Late\|Half Day\|Absent\|On Leave), `branch` (string)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "items": [
      {
        "employee": {
          "id": "2",
          "code": "RNG-EMP-1008",
          "name": "Raja sathyavan.S",
          "designation": "Doctor",
          "branch": "Renew Madurai"
        },
        "status": "Late",
        "check_in": "10:12",
        "check_out": "-",
        "hours": "-",
        "actions": []
      }
    ],
    "stats": [
      {
        "key": "present",
        "label": "Present",
        "value": 37,
        "icon": "check",
        "tone": "green",
        "filled": true
      },
      {
        "key": "late",
        "label": "Late",
        "value": 12,
        "icon": "clock",
        "tone": "amber",
        "filled": true
      },
      {
        "key": "absent",
        "label": "Absent",
        "value": 9,
        "icon": "close",
        "tone": "red",
        "filled": true
      },
      {
        "key": "on_leave",
        "label": "On leave",
        "value": 4,
        "icon": "calendar",
        "tone": "purple",
        "filled": true
      }
    ],
    "filters": [
      {
        "key": "date",
        "label": "Date",
        "type": "date",
        "value": ""
      },
      {
        "key": "status",
        "label": "Status",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All status"
          },
          {
            "value": "Present",
            "label": "Present",
            "count": 12
          },
          {
            "value": "Late",
            "label": "Late",
            "count": 7
          },
          {
            "value": "Half Day",
            "label": "Half Day",
            "count": 3
          },
          {
            "value": "Absent",
            "label": "Absent",
            "count": 1
          },
          {
            "value": "On Leave",
            "label": "On Leave",
            "count": 5
          }
        ]
      },
      {
        "key": "branch",
        "label": "Branch",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All branches"
          }
        ],
        "note": "options are loaded from the server"
      }
    ],
    "tabs": [],
    "capabilities": {
      "create": false,
      "edit": false,
      "delete": false,
      "export": false
    }
  },
  "meta": {
    "pagination": {
      "page": 1,
      "per_page": 20,
      "total": 37,
      "total_pages": 2,
      "has_more": true
    }
  },
  "errors": null
}
```

Search + filter + sort + page: `GET https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/attendance?search=a&date=value&sort=created_at&order=desc&page=1&per_page=10` → same shape, `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 10,
    "total": 1,
    "total_pages": 1,
    "has_more": false
  }
}
```

Empty list: `items: []` and `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 20,
    "total": 0,
    "total_pages": 0,
    "has_more": false
  }
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"hr.attendance.list"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | all | [] | {"create":false,"edit":false,"delete":false,"export":false} | - |
| manager | branch | [] | {"create":false,"edit":false,"delete":false,"export":false} | - |
| hr | hr | [] | {"create":false,"edit":false,"delete":false,"export":false} | - |

---

### C14. HR - Leave

| Method | Path | Name | Permission | Roles (scope) |
|---|---|---|---|---|
| GET | `/{r}/hr/leave-requests` | List Leave Records | `hr.leave_requests.list` | A (all), H (hr) |
| POST | `/{r}/hr/leave-requests/{id}/approve` | Approve leave request | `hr.leave.approve` | A (all), H (hr) |
| POST | `/{r}/hr/leave-requests/{id}/reject` | Reject leave request | `hr.leave.reject` | A (all), H (hr) |

`{r}` = `{role_id}`. Roles: A Admin · M Manager · H HR · T Telecaller · S Staff.

#### C14.1 List Leave Records

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/leave-requests`

- Screens: HR Management - Leave & Permission
- Permission: `hr.leave_requests.list` · Roles: A (all), H (hr)

Query: `page` (number (default 1)), `per_page` (number (default 20, max 100)), `search` (string), `sort` (string (field name, e.g. created_at)), `order` (asc\|desc (default desc)), `kind` (Leave\|Permission\|Notice), `status` (Pending\|Approved\|Rejected), `employee_id` (string), `from` (date), `to` (date)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "items": [
      {
        "id": "r2",
        "req_no": "LV-2026-0008",
        "employee_id": "4",
        "kind": "Leave",
        "type": "Casual Leave",
        "from": "2026-12-12",
        "to": "2026-12-13",
        "duration": "2 days",
        "reason": "Family function",
        "status": "Pending",
        "actions": [
          "approve",
          "reject"
        ]
      }
    ],
    "stats": [
      {
        "key": "pending",
        "label": "Pending",
        "value": 37,
        "icon": "alert",
        "tone": "amber",
        "filled": true
      },
      {
        "key": "approved",
        "label": "Approved",
        "value": 12,
        "icon": "check",
        "tone": "green",
        "filled": true
      },
      {
        "key": "rejected",
        "label": "Rejected",
        "value": 9,
        "icon": "close",
        "tone": "red",
        "filled": true
      }
    ],
    "filters": [
      {
        "key": "kind",
        "label": "Kind",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All kind"
          },
          {
            "value": "Leave",
            "label": "Leave",
            "count": 12
          },
          {
            "value": "Permission",
            "label": "Permission",
            "count": 7
          },
          {
            "value": "Notice",
            "label": "Notice",
            "count": 3
          }
        ]
      },
      {
        "key": "status",
        "label": "Status",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All status"
          },
          {
            "value": "Pending",
            "label": "Pending",
            "count": 12
          },
          {
            "value": "Approved",
            "label": "Approved",
            "count": 7
          },
          {
            "value": "Rejected",
            "label": "Rejected",
            "count": 3
          }
        ]
      },
      {
        "key": "employee_id",
        "label": "Employee id",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All employee ids"
          }
        ],
        "note": "options are loaded from the server"
      },
      {
        "key": "from",
        "label": "From",
        "type": "date",
        "value": ""
      },
      {
        "key": "to",
        "label": "To",
        "type": "date",
        "value": ""
      }
    ],
    "tabs": [],
    "capabilities": {
      "create": false,
      "edit": false,
      "delete": false,
      "export": false
    }
  },
  "meta": {
    "pagination": {
      "page": 1,
      "per_page": 20,
      "total": 37,
      "total_pages": 2,
      "has_more": true
    }
  },
  "errors": null
}
```

Search + filter + sort + page: `GET https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/leave-requests?search=a&kind=Leave&sort=created_at&order=desc&page=1&per_page=10` → same shape, `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 10,
    "total": 1,
    "total_pages": 1,
    "has_more": false
  }
}
```

Empty list: `items: []` and `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 20,
    "total": 0,
    "total_pages": 0,
    "has_more": false
  }
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"hr.leave_requests.list"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | all | ["approve","reject"] | {"create":false,"edit":false,"delete":false,"export":false} | - |
| hr | hr | ["approve","reject"] | {"create":false,"edit":false,"delete":false,"export":false} | - |

#### C14.2 Approve leave request

`POST https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/leave-requests/{id}/approve`

- Screens: HR Management - Leave & Permission
- Permission: `hr.leave.approve` · Roles: A (all), H (hr)

Path: `id` (Leave request id)

| Body field | Type | Required | Rules |
|---|---|---|---|
| `remarks` | string | no | - |

Request body:
```json
{
  "remarks": ""
}
```

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "Done",
  "data": {
    "item": {
      "id": "r2",
      "req_no": "LV-2026-0008",
      "employee_id": "4",
      "kind": "Leave",
      "type": "Casual Leave",
      "from": "2026-12-12",
      "to": "2026-12-13",
      "duration": "2 days",
      "reason": "Family function",
      "status": "Approved",
      "actions": [
        "view"
      ]
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"hr.leave.approve"}`
- **404** `{"success":false,"code":"NOT_FOUND","message":"Record not found.","data":null,"errors":null}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

#### C14.3 Reject leave request

`POST https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/leave-requests/{id}/reject`

- Screens: HR Management - Leave & Permission
- Permission: `hr.leave.reject` · Roles: A (all), H (hr)

Path: `id` (Leave request id)

| Body field | Type | Required | Rules |
|---|---|---|---|
| `remarks` | string | yes | required |

Request body:
```json
{
  "remarks": "Staff short that day"
}
```

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "Done",
  "data": {
    "item": {
      "id": "r2",
      "req_no": "LV-2026-0008",
      "employee_id": "4",
      "kind": "Leave",
      "type": "Casual Leave",
      "from": "2026-12-12",
      "to": "2026-12-13",
      "duration": "2 days",
      "reason": "Family function",
      "status": "Rejected",
      "actions": [
        "view"
      ]
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"hr.leave.reject"}`
- **404** `{"success":false,"code":"NOT_FOUND","message":"Record not found.","data":null,"errors":null}`
- **422** `{"success":false,"code":"VALIDATION_ERROR","message":"Please fix the highlighted fields.","data":null,"errors":{"remarks":["Remarks is required."]}}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

---

### C15. HR - Recruitment

| Method | Path | Name | Permission | Roles (scope) |
|---|---|---|---|---|
| GET | `/{r}/hr/manpower-requests` | List Manpower Requests | `hr.manpower_requests.list` | A (all), H (hr) |
| GET | `/{r}/hr/manpower-requests/form` | Manpower Request form schema | `hr.manpower_requests.create` | A (all), H (hr) |
| POST | `/{r}/hr/manpower-requests` | Create Manpower Request | `hr.manpower_requests.create` | A (all), H (hr) |
| POST | `/{r}/hr/manpower-requests/{id}/approve` | Approve manpower request | `hr.recruitment.approve` | A (all) |
| POST | `/{r}/hr/manpower-requests/{id}/reject` | Reject manpower request | `hr.recruitment.reject` | A (all) |
| GET | `/{r}/hr/vacancies` | List Vacancies | `hr.vacancies.list` | A (all), H (hr) |
| GET | `/{r}/hr/candidates` | List Candidates | `hr.candidates.list` | A (all), H (hr) |
| PUT | `/{r}/hr/candidates/{id}` | Update Candidate | `hr.candidates.update` | A (all), H (hr) |

`{r}` = `{role_id}`. Roles: A Admin · M Manager · H HR · T Telecaller · S Staff.

#### C15.1 List Manpower Requests

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/manpower-requests`

- Screens: HR Management - Recruitment (Manpower)
- Permission: `hr.manpower_requests.list` · Roles: A (all), H (hr)

Query: `page` (number (default 1)), `per_page` (number (default 20, max 100)), `search` (string), `sort` (string (field name, e.g. created_at)), `order` (asc\|desc (default desc)), `status` (Pending\|Approved\|Rejected), `branch` (string), `department` (string)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "items": [
      {
        "id": "m3",
        "req_no": "MR-2026-0003",
        "designation": "Doctor",
        "branch": "Chennai",
        "department": "Clinical",
        "positions": 2,
        "budget_min": 50000,
        "budget_max": 60000,
        "monthly_total": 120000,
        "requested_by": "Sathya",
        "status": "Pending",
        "actions": [
          "approve",
          "reject"
        ]
      }
    ],
    "stats": [
      {
        "key": "pending",
        "label": "Pending",
        "value": 37,
        "icon": "alert",
        "tone": "amber",
        "filled": true
      },
      {
        "key": "approved",
        "label": "Approved",
        "value": 12,
        "icon": "check",
        "tone": "green",
        "filled": true
      },
      {
        "key": "positions",
        "label": "Open positions",
        "value": 9,
        "icon": "users",
        "tone": "blue",
        "filled": true
      }
    ],
    "filters": [
      {
        "key": "status",
        "label": "Status",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All status"
          },
          {
            "value": "Pending",
            "label": "Pending",
            "count": 12
          },
          {
            "value": "Approved",
            "label": "Approved",
            "count": 7
          },
          {
            "value": "Rejected",
            "label": "Rejected",
            "count": 3
          }
        ]
      },
      {
        "key": "branch",
        "label": "Branch",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All branches"
          }
        ],
        "note": "options are loaded from the server"
      },
      {
        "key": "department",
        "label": "Department",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All departments"
          }
        ],
        "note": "options are loaded from the server"
      }
    ],
    "tabs": [],
    "capabilities": {
      "create": true,
      "edit": false,
      "delete": false,
      "export": false
    }
  },
  "meta": {
    "pagination": {
      "page": 1,
      "per_page": 20,
      "total": 37,
      "total_pages": 2,
      "has_more": true
    }
  },
  "errors": null
}
```

Search + filter + sort + page: `GET https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/manpower-requests?search=a&status=Pending&sort=created_at&order=desc&page=1&per_page=10` → same shape, `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 10,
    "total": 1,
    "total_pages": 1,
    "has_more": false
  }
}
```

Empty list: `items: []` and `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 20,
    "total": 0,
    "total_pages": 0,
    "has_more": false
  }
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"hr.manpower_requests.list"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | all | ["approve","reject"] | {"create":true,"edit":false,"delete":false,"export":false} | - |
| hr | hr | [] | {"create":true,"edit":false,"delete":false,"export":false} | - |

#### C15.2 Manpower Request form schema

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/manpower-requests/form`

- Screens: HR Management - Recruitment (Manpower)
- Permission: `hr.manpower_requests.create` · Roles: A (all), H (hr)

Query: `id` (optional: record id when editing)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "fields": [
      {
        "key": "designation",
        "label": "Designation",
        "type": "text",
        "required": true,
        "placeholder": "",
        "validation": {
          "rules": [
            "required"
          ]
        }
      },
      {
        "key": "branch",
        "label": "Branch",
        "type": "text",
        "required": true,
        "placeholder": "",
        "validation": {
          "rules": [
            "required"
          ]
        }
      },
      {
        "key": "department",
        "label": "Department",
        "type": "text",
        "required": true,
        "placeholder": "",
        "validation": {
          "rules": [
            "required"
          ]
        }
      },
      {
        "key": "positions",
        "label": "Positions",
        "type": "number",
        "required": true,
        "placeholder": "",
        "validation": {
          "rules": [
            "required",
            "number >= 0"
          ]
        }
      },
      {
        "key": "budget_min",
        "label": "Budget min",
        "type": "number",
        "required": true,
        "placeholder": "",
        "validation": {
          "rules": [
            "required",
            "number >= 0"
          ]
        }
      },
      {
        "key": "budget_max",
        "label": "Budget max",
        "type": "number",
        "required": true,
        "placeholder": "",
        "validation": {
          "rules": [
            "required",
            "number >= 0"
          ]
        }
      }
    ],
    "values": {
      "id": "m3",
      "req_no": "MR-2026-0003",
      "designation": "Doctor",
      "branch": "Chennai",
      "department": "Clinical",
      "positions": 2,
      "budget_min": 50000,
      "budget_max": 60000,
      "monthly_total": 120000,
      "requested_by": "Sathya",
      "status": "Pending"
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"hr.manpower_requests.create"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

#### C15.3 Create Manpower Request

`POST https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/manpower-requests`

- Screens: HR Management - Recruitment (Manpower)
- Permission: `hr.manpower_requests.create` · Roles: A (all), H (hr)

| Body field | Type | Required | Rules |
|---|---|---|---|
| `designation` | string | yes | required |
| `branch` | string | yes | required |
| `department` | string | yes | required |
| `positions` | number | yes | required; number >= 0 |
| `budget_min` | number | yes | required; number >= 0 |
| `budget_max` | number | yes | required; number >= 0 |

Request body:
```json
{
  "designation": "Doctor",
  "branch": "Chennai",
  "department": "Clinical",
  "positions": 2,
  "budget_min": 50000,
  "budget_max": 60000
}
```

Response 201:
```json
{
  "success": true,
  "code": "CREATED",
  "message": "Created",
  "data": {
    "item": {
      "id": "m3",
      "req_no": "MR-2026-0003",
      "designation": "Doctor",
      "branch": "Chennai",
      "department": "Clinical",
      "positions": 2,
      "budget_min": 50000,
      "budget_max": 60000,
      "monthly_total": 120000,
      "requested_by": "Sathya",
      "status": "Pending",
      "actions": [
        "approve",
        "reject"
      ]
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"hr.manpower_requests.create"}`
- **422** `{"success":false,"code":"VALIDATION_ERROR","message":"Please fix the highlighted fields.","data":null,"errors":{"designation":["Designation is required."],"branch":["Branch is required."]}}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

#### C15.4 Approve manpower request

`POST https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/manpower-requests/{id}/approve`

- Screens: HR Management - Recruitment
- Permission: `hr.recruitment.approve` · Roles: A (all)

Path: `id` (Manpower request id)

| Body field | Type | Required | Rules |
|---|---|---|---|
| `remarks` | string | no | - |

Request body:
```json
{
  "remarks": ""
}
```

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "Done",
  "data": {
    "item": {
      "id": "m3",
      "req_no": "MR-2026-0003",
      "designation": "Doctor",
      "branch": "Chennai",
      "department": "Clinical",
      "positions": 2,
      "budget_min": 50000,
      "budget_max": 60000,
      "monthly_total": 120000,
      "requested_by": "Sathya",
      "status": "Approved",
      "actions": [
        "view"
      ]
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"hr.recruitment.approve"}`
- **404** `{"success":false,"code":"NOT_FOUND","message":"Record not found.","data":null,"errors":null}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

#### C15.5 Reject manpower request

`POST https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/manpower-requests/{id}/reject`

- Screens: HR Management - Recruitment
- Permission: `hr.recruitment.reject` · Roles: A (all)

Path: `id` (Manpower request id)

| Body field | Type | Required | Rules |
|---|---|---|---|
| `remarks` | string | yes | required |

Request body:
```json
{
  "remarks": "Budget not approved"
}
```

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "Done",
  "data": {
    "item": {
      "id": "m3",
      "req_no": "MR-2026-0003",
      "designation": "Doctor",
      "branch": "Chennai",
      "department": "Clinical",
      "positions": 2,
      "budget_min": 50000,
      "budget_max": 60000,
      "monthly_total": 120000,
      "requested_by": "Sathya",
      "status": "Rejected",
      "actions": [
        "view"
      ]
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"hr.recruitment.reject"}`
- **404** `{"success":false,"code":"NOT_FOUND","message":"Record not found.","data":null,"errors":null}`
- **422** `{"success":false,"code":"VALIDATION_ERROR","message":"Please fix the highlighted fields.","data":null,"errors":{"remarks":["Remarks is required."]}}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

#### C15.6 List Vacancies

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/vacancies`

- Screens: HR Management - Recruitment (Vacancies)
- Permission: `hr.vacancies.list` · Roles: A (all), H (hr)

Query: `page` (number (default 1)), `per_page` (number (default 20, max 100)), `search` (string), `sort` (string (field name, e.g. created_at)), `order` (asc\|desc (default desc)), `branch` (string)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "items": [
      {
        "id": "v1",
        "title": "SEO Executive",
        "branch": "Renew Madurai",
        "positions": 1,
        "applicants": 1,
        "posted": "2026-12-02",
        "portals": [
          "LinkedIn",
          "Naukri"
        ],
        "actions": []
      }
    ],
    "stats": [
      {
        "key": "vacancies",
        "label": "Vacancies",
        "value": 37,
        "icon": "briefcase",
        "tone": "blue",
        "filled": true
      },
      {
        "key": "applicants",
        "label": "Applicants",
        "value": 12,
        "icon": "users",
        "tone": "green",
        "filled": true
      }
    ],
    "filters": [
      {
        "key": "branch",
        "label": "Branch",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All branches"
          }
        ],
        "note": "options are loaded from the server"
      }
    ],
    "tabs": [],
    "capabilities": {
      "create": false,
      "edit": false,
      "delete": false,
      "export": false
    }
  },
  "meta": {
    "pagination": {
      "page": 1,
      "per_page": 20,
      "total": 37,
      "total_pages": 2,
      "has_more": true
    }
  },
  "errors": null
}
```

Search + filter + sort + page: `GET https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/vacancies?search=a&branch=value&sort=created_at&order=desc&page=1&per_page=10` → same shape, `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 10,
    "total": 1,
    "total_pages": 1,
    "has_more": false
  }
}
```

Empty list: `items: []` and `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 20,
    "total": 0,
    "total_pages": 0,
    "has_more": false
  }
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"hr.vacancies.list"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | all | [] | {"create":false,"edit":false,"delete":false,"export":false} | - |
| hr | hr | [] | {"create":false,"edit":false,"delete":false,"export":false} | - |

#### C15.7 List Candidates

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/candidates`

- Screens: HR Management - Recruitment (Candidates)
- Permission: `hr.candidates.list` · Roles: A (all), H (hr)

Query: `page` (number (default 1)), `per_page` (number (default 20, max 100)), `search` (string), `sort` (string (field name, e.g. created_at)), `order` (asc\|desc (default desc)), `stage` (Applied\|Screening\|Interview\|Offer), `role` (string), `source` (string)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "items": [
      {
        "id": "c1",
        "name": "Divya Lakshmi",
        "role": "SEO Executive",
        "source": "LinkedIn",
        "experience": "2 yrs",
        "mobile": "9876543210",
        "stage": "Interview",
        "actions": [
          "edit"
        ]
      }
    ],
    "stats": [
      {
        "key": "applied",
        "label": "Applied",
        "value": 37,
        "icon": "plus",
        "tone": "blue",
        "filled": true
      },
      {
        "key": "interview",
        "label": "Interview",
        "value": 12,
        "icon": "phone",
        "tone": "amber",
        "filled": true
      },
      {
        "key": "offer",
        "label": "Offer",
        "value": 9,
        "icon": "check",
        "tone": "green",
        "filled": true
      }
    ],
    "filters": [
      {
        "key": "stage",
        "label": "Stage",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All stage"
          },
          {
            "value": "Applied",
            "label": "Applied",
            "count": 12
          },
          {
            "value": "Screening",
            "label": "Screening",
            "count": 7
          },
          {
            "value": "Interview",
            "label": "Interview",
            "count": 3
          },
          {
            "value": "Offer",
            "label": "Offer",
            "count": 1
          }
        ]
      },
      {
        "key": "role",
        "label": "Role",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All roles"
          }
        ],
        "note": "options are loaded from the server"
      },
      {
        "key": "source",
        "label": "Source",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All sources"
          }
        ],
        "note": "options are loaded from the server"
      }
    ],
    "tabs": [],
    "capabilities": {
      "create": false,
      "edit": true,
      "delete": false,
      "export": false
    }
  },
  "meta": {
    "pagination": {
      "page": 1,
      "per_page": 20,
      "total": 37,
      "total_pages": 2,
      "has_more": true
    }
  },
  "errors": null
}
```

Search + filter + sort + page: `GET https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/candidates?search=a&stage=Applied&sort=created_at&order=desc&page=1&per_page=10` → same shape, `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 10,
    "total": 1,
    "total_pages": 1,
    "has_more": false
  }
}
```

Empty list: `items: []` and `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 20,
    "total": 0,
    "total_pages": 0,
    "has_more": false
  }
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"hr.candidates.list"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | all | ["edit"] | {"create":false,"edit":true,"delete":false,"export":false} | - |
| hr | hr | ["edit"] | {"create":false,"edit":true,"delete":false,"export":false} | - |

#### C15.8 Update Candidate

`PUT https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/candidates/{id}`

- Screens: HR Management - Recruitment (Candidates)
- Permission: `hr.candidates.update` · Roles: A (all), H (hr)

Path: `id` (Candidate id)

| Body field | Type | Required | Rules |
|---|---|---|---|
| `stage` | "Applied"\|"Screening"\|"Interview"\|"Offer" | no | one of: Applied, Screening, Interview, Offer |

Request body:
```json
{
  "stage": "Offer"
}
```

Response 200:
```json
{
  "success": true,
  "code": "UPDATED",
  "message": "Updated",
  "data": {
    "item": {
      "id": "c1",
      "name": "Divya Lakshmi",
      "role": "SEO Executive",
      "source": "LinkedIn",
      "experience": "2 yrs",
      "mobile": "9876543210",
      "stage": "Interview",
      "actions": [
        "edit"
      ]
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"hr.candidates.update"}`
- **404** `{"success":false,"code":"NOT_FOUND","message":"Record not found.","data":null,"errors":null}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

---

### C16. HR - Payroll

| Method | Path | Name | Permission | Roles (scope) |
|---|---|---|---|---|
| GET | `/{r}/hr/payroll` | Payroll run for a month | `hr.payroll.list` | A (all), H (hr) |
| POST | `/{r}/hr/payroll/process` | Process payroll | `hr.payroll.approve` | A (all) |

`{r}` = `{role_id}`. Roles: A Admin · M Manager · H HR · T Telecaller · S Staff.

#### C16.1 Payroll run for a month

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/payroll`

- Screens: HR Management - Payroll
- Permission: `hr.payroll.list` · Roles: A (all), H (hr)

Query: `page` (number (default 1)), `per_page` (number (default 20, max 100)), `search` (string), `sort` (string (field name, e.g. created_at)), `order` (asc\|desc (default desc)), `month` (YYYY-MM (default current)), `branch` (string)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "items": [
      {
        "employee": {
          "id": "2",
          "code": "RNG-EMP-1008",
          "name": "Raja sathyavan.S",
          "designation": "Doctor",
          "branch": "Renew Madurai"
        },
        "paid_days": 26,
        "working_days": 26,
        "gross": 18000,
        "bonus": 0,
        "lop": 0,
        "deductions": 1980,
        "net": 16020,
        "actions": []
      }
    ],
    "totals": {
      "gross": 18000,
      "bonus": 0,
      "lop": 0,
      "deductions": 1980,
      "net": 16020
    },
    "stats": [
      {
        "key": "gross",
        "label": "Gross",
        "value": 37,
        "icon": "wallet",
        "tone": "blue",
        "filled": true
      },
      {
        "key": "deductions",
        "label": "Deductions",
        "value": 12,
        "icon": "minus",
        "tone": "red",
        "filled": true
      },
      {
        "key": "net",
        "label": "Net pay",
        "value": 9,
        "icon": "check",
        "tone": "green",
        "filled": true
      }
    ],
    "filters": [
      {
        "key": "month",
        "label": "Month",
        "type": "date",
        "value": ""
      },
      {
        "key": "branch",
        "label": "Branch",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All branches"
          }
        ],
        "note": "options are loaded from the server"
      }
    ],
    "tabs": [],
    "capabilities": {
      "create": false,
      "edit": false,
      "delete": false,
      "export": false
    }
  },
  "meta": {
    "pagination": {
      "page": 1,
      "per_page": 20,
      "total": 37,
      "total_pages": 2,
      "has_more": true
    }
  },
  "errors": null
}
```

Search + filter + sort + page: `GET https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/payroll?search=a&month=value&sort=created_at&order=desc&page=1&per_page=10` → same shape, `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 10,
    "total": 1,
    "total_pages": 1,
    "has_more": false
  }
}
```

Empty list: `items: []` and `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 20,
    "total": 0,
    "total_pages": 0,
    "has_more": false
  }
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"hr.payroll.list"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | all | [] | {"create":false,"edit":false,"delete":false,"export":false} | - |
| hr | hr | [] | {"create":false,"edit":false,"delete":false,"export":false} | - |

#### C16.2 Process payroll

`POST https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/payroll/process`

- Screens: HR Management - Payroll
- Permission: `hr.payroll.approve` · Roles: A (all)

| Body field | Type | Required | Rules |
|---|---|---|---|
| `month` | YYYY-MM | yes | required |

Request body:
```json
{
  "month": "2026-12"
}
```

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "month": "2026-12",
    "processed": 4,
    "status": "Draft"
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"hr.payroll.approve"}`
- **422** `{"success":false,"code":"VALIDATION_ERROR","message":"Please fix the highlighted fields.","data":null,"errors":{"month":["Month is required."]}}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

---

### C17. HR - Appraisals

| Method | Path | Name | Permission | Roles (scope) |
|---|---|---|---|---|
| GET | `/{r}/hr/appraisals` | List Appraisal Records | `hr.appraisals.list` | A (all), H (hr) |
| GET | `/{r}/hr/appraisals/form` | Appraisal Record form schema | `hr.appraisals.create` | A (all), H (hr) |
| POST | `/{r}/hr/appraisals` | Create Appraisal Record | `hr.appraisals.create` | A (all), H (hr) |
| POST | `/{r}/hr/appraisals/{id}/approve` | Approve appraisal | `hr.appraisals.approve` | A (all) |
| POST | `/{r}/hr/appraisals/{id}/release` | Release appraisal | `hr.appraisals.status_update` | A (all), H (hr) |
| GET | `/{r}/hr/bonuses` | List Bonus Records | `hr.bonuses.list` | A (all), H (hr) |
| GET | `/{r}/hr/bonuses/form` | Bonus Record form schema | `hr.bonuses.create` | A (all), H (hr) |
| POST | `/{r}/hr/bonuses` | Create Bonus Record | `hr.bonuses.create` | A (all), H (hr) |
| POST | `/{r}/hr/bonuses/{id}/approve` | Approve bonus | `hr.bonuses.approve` | A (all) |

`{r}` = `{role_id}`. Roles: A Admin · M Manager · H HR · T Telecaller · S Staff.

#### C17.1 List Appraisal Records

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/appraisals`

- Screens: HR Management - Appraisals & Bonus
- Permission: `hr.appraisals.list` · Roles: A (all), H (hr)

Query: `page` (number (default 1)), `per_page` (number (default 20, max 100)), `search` (string), `sort` (string (field name, e.g. created_at)), `order` (asc\|desc (default desc)), `status` (Submitted\|Approved\|Released\|Rejected), `employee_id` (string), `cycle` (string)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "items": [
      {
        "id": "ap2",
        "employee_id": "2",
        "cycle": "Annual 2026",
        "rating": 5,
        "kpi": 94,
        "increment_pct": 15,
        "effective": "2027-01-01",
        "status": "Approved",
        "actions": [
          "approve",
          "release"
        ]
      }
    ],
    "stats": [
      {
        "key": "submitted",
        "label": "Submitted",
        "value": 37,
        "icon": "alert",
        "tone": "amber",
        "filled": true
      },
      {
        "key": "approved",
        "label": "Approved",
        "value": 12,
        "icon": "check",
        "tone": "green",
        "filled": true
      },
      {
        "key": "released",
        "label": "Released",
        "value": 9,
        "icon": "check",
        "tone": "purple",
        "filled": true
      }
    ],
    "filters": [
      {
        "key": "status",
        "label": "Status",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All status"
          },
          {
            "value": "Submitted",
            "label": "Submitted",
            "count": 12
          },
          {
            "value": "Approved",
            "label": "Approved",
            "count": 7
          },
          {
            "value": "Released",
            "label": "Released",
            "count": 3
          },
          {
            "value": "Rejected",
            "label": "Rejected",
            "count": 1
          }
        ]
      },
      {
        "key": "employee_id",
        "label": "Employee id",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All employee ids"
          }
        ],
        "note": "options are loaded from the server"
      },
      {
        "key": "cycle",
        "label": "Cycle",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All cycles"
          }
        ],
        "note": "options are loaded from the server"
      }
    ],
    "tabs": [],
    "capabilities": {
      "create": true,
      "edit": false,
      "delete": false,
      "export": false
    }
  },
  "meta": {
    "pagination": {
      "page": 1,
      "per_page": 20,
      "total": 37,
      "total_pages": 2,
      "has_more": true
    }
  },
  "errors": null
}
```

Search + filter + sort + page: `GET https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/appraisals?search=a&status=Submitted&sort=created_at&order=desc&page=1&per_page=10` → same shape, `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 10,
    "total": 1,
    "total_pages": 1,
    "has_more": false
  }
}
```

Empty list: `items: []` and `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 20,
    "total": 0,
    "total_pages": 0,
    "has_more": false
  }
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"hr.appraisals.list"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | all | ["approve","release"] | {"create":true,"edit":false,"delete":false,"export":false} | - |
| hr | hr | ["release"] | {"create":true,"edit":false,"delete":false,"export":false} | - |

#### C17.2 Appraisal Record form schema

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/appraisals/form`

- Screens: HR Management - Appraisals & Bonus
- Permission: `hr.appraisals.create` · Roles: A (all), H (hr)

Query: `id` (optional: record id when editing)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "fields": [
      {
        "key": "employee_id",
        "label": "Employee id",
        "type": "text",
        "required": false,
        "placeholder": "",
        "validation": {
          "rules": []
        }
      },
      {
        "key": "cycle",
        "label": "Cycle",
        "type": "text",
        "required": true,
        "placeholder": "",
        "validation": {
          "rules": [
            "required"
          ]
        }
      },
      {
        "key": "rating",
        "label": "Rating",
        "type": "number",
        "required": true,
        "placeholder": "",
        "validation": {
          "rules": [
            "required",
            "number >= 0"
          ]
        }
      },
      {
        "key": "kpi",
        "label": "Kpi",
        "type": "number",
        "required": true,
        "placeholder": "",
        "validation": {
          "rules": [
            "required",
            "number >= 0"
          ]
        }
      },
      {
        "key": "increment_pct",
        "label": "Increment pct",
        "type": "number",
        "required": true,
        "placeholder": "",
        "validation": {
          "rules": [
            "required"
          ]
        }
      },
      {
        "key": "effective",
        "label": "Effective",
        "type": "date",
        "required": true,
        "placeholder": "",
        "validation": {
          "rules": [
            "required",
            "date YYYY-MM-DD"
          ]
        }
      }
    ],
    "values": {
      "id": "ap2",
      "employee_id": "2",
      "cycle": "Annual 2026",
      "rating": 5,
      "kpi": 94,
      "increment_pct": 15,
      "effective": "2027-01-01",
      "status": "Approved"
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"hr.appraisals.create"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

#### C17.3 Create Appraisal Record

`POST https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/appraisals`

- Screens: HR Management - Appraisals & Bonus
- Permission: `hr.appraisals.create` · Roles: A (all), H (hr)

| Body field | Type | Required | Rules |
|---|---|---|---|
| `employee_id` | string | no | - |
| `cycle` | string | yes | required |
| `rating` | number | yes | required; number >= 0 |
| `kpi` | number | yes | required; number >= 0 |
| `increment_pct` | number | yes | required |
| `effective` | date | yes | required; date YYYY-MM-DD |

Request body:
```json
{
  "employee_id": "2",
  "cycle": "Annual 2026",
  "rating": 5,
  "kpi": 94,
  "increment_pct": 15,
  "effective": "2027-01-01"
}
```

Response 201:
```json
{
  "success": true,
  "code": "CREATED",
  "message": "Created",
  "data": {
    "item": {
      "id": "ap2",
      "employee_id": "2",
      "cycle": "Annual 2026",
      "rating": 5,
      "kpi": 94,
      "increment_pct": 15,
      "effective": "2027-01-01",
      "status": "Approved",
      "actions": [
        "approve",
        "release"
      ]
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"hr.appraisals.create"}`
- **422** `{"success":false,"code":"VALIDATION_ERROR","message":"Please fix the highlighted fields.","data":null,"errors":{"cycle":["Cycle is required."],"rating":["Rating is required."]}}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

#### C17.4 Approve appraisal

`POST https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/appraisals/{id}/approve`

- Screens: HR Management - Appraisals & Bonus
- Permission: `hr.appraisals.approve` · Roles: A (all)

Path: `id` (Appraisal id)

| Body field | Type | Required | Rules |
|---|---|---|---|
| `remarks` | string | no | - |

Request body:
```json
{
  "remarks": ""
}
```

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "Done",
  "data": {
    "item": {
      "id": "ap2",
      "employee_id": "2",
      "cycle": "Annual 2026",
      "rating": 5,
      "kpi": 94,
      "increment_pct": 15,
      "effective": "2027-01-01",
      "status": "Approved",
      "actions": [
        "view"
      ]
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"hr.appraisals.approve"}`
- **404** `{"success":false,"code":"NOT_FOUND","message":"Record not found.","data":null,"errors":null}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

#### C17.5 Release appraisal

`POST https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/appraisals/{id}/release`

- Screens: HR Management - Appraisals & Bonus
- Permission: `hr.appraisals.status_update` · Roles: A (all), H (hr)

Path: `id` (Appraisal id)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "Done",
  "data": {
    "item": {
      "id": "ap2",
      "employee_id": "2",
      "cycle": "Annual 2026",
      "rating": 5,
      "kpi": 94,
      "increment_pct": 15,
      "effective": "2027-01-01",
      "status": "Released",
      "actions": [
        "view"
      ]
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"hr.appraisals.status_update"}`
- **404** `{"success":false,"code":"NOT_FOUND","message":"Record not found.","data":null,"errors":null}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

#### C17.6 List Bonus Records

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/bonuses`

- Screens: HR Management - Appraisals & Bonus
- Permission: `hr.bonuses.list` · Roles: A (all), H (hr)

Query: `page` (number (default 1)), `per_page` (number (default 20, max 100)), `search` (string), `sort` (string (field name, e.g. created_at)), `order` (asc\|desc (default desc)), `status` (Submitted\|Approved\|Released\|Rejected), `employee_id` (string), `pay_month` (string)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "items": [
      {
        "id": "b1",
        "employee_id": "1",
        "type": "Joining Bonus",
        "reason": "Welcome bonus",
        "pay_month": "Dec 2026",
        "amount": 5000,
        "status": "Approved",
        "actions": [
          "approve"
        ]
      }
    ],
    "stats": [
      {
        "key": "submitted",
        "label": "Submitted",
        "value": 37,
        "icon": "alert",
        "tone": "amber",
        "filled": true
      },
      {
        "key": "approved",
        "label": "Approved",
        "value": 12,
        "icon": "check",
        "tone": "green",
        "filled": true
      },
      {
        "key": "released",
        "label": "Released",
        "value": 9,
        "icon": "check",
        "tone": "purple",
        "filled": true
      }
    ],
    "filters": [
      {
        "key": "status",
        "label": "Status",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All status"
          },
          {
            "value": "Submitted",
            "label": "Submitted",
            "count": 12
          },
          {
            "value": "Approved",
            "label": "Approved",
            "count": 7
          },
          {
            "value": "Released",
            "label": "Released",
            "count": 3
          },
          {
            "value": "Rejected",
            "label": "Rejected",
            "count": 1
          }
        ]
      },
      {
        "key": "employee_id",
        "label": "Employee id",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All employee ids"
          }
        ],
        "note": "options are loaded from the server"
      },
      {
        "key": "pay_month",
        "label": "Pay month",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All pay months"
          }
        ],
        "note": "options are loaded from the server"
      }
    ],
    "tabs": [],
    "capabilities": {
      "create": true,
      "edit": false,
      "delete": false,
      "export": false
    }
  },
  "meta": {
    "pagination": {
      "page": 1,
      "per_page": 20,
      "total": 37,
      "total_pages": 2,
      "has_more": true
    }
  },
  "errors": null
}
```

Search + filter + sort + page: `GET https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/bonuses?search=a&status=Submitted&sort=created_at&order=desc&page=1&per_page=10` → same shape, `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 10,
    "total": 1,
    "total_pages": 1,
    "has_more": false
  }
}
```

Empty list: `items: []` and `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 20,
    "total": 0,
    "total_pages": 0,
    "has_more": false
  }
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"hr.bonuses.list"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | all | ["approve"] | {"create":true,"edit":false,"delete":false,"export":false} | - |
| hr | hr | [] | {"create":true,"edit":false,"delete":false,"export":false} | - |

#### C17.7 Bonus Record form schema

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/bonuses/form`

- Screens: HR Management - Appraisals & Bonus
- Permission: `hr.bonuses.create` · Roles: A (all), H (hr)

Query: `id` (optional: record id when editing)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "fields": [
      {
        "key": "employee_id",
        "label": "Employee id",
        "type": "text",
        "required": false,
        "placeholder": "",
        "validation": {
          "rules": []
        }
      },
      {
        "key": "type",
        "label": "Type",
        "type": "text",
        "required": true,
        "placeholder": "",
        "validation": {
          "rules": [
            "required"
          ]
        }
      },
      {
        "key": "reason",
        "label": "Reason",
        "type": "textarea",
        "required": true,
        "placeholder": "",
        "validation": {
          "rules": [
            "required"
          ]
        }
      },
      {
        "key": "pay_month",
        "label": "Pay month",
        "type": "text",
        "required": true,
        "placeholder": "",
        "validation": {
          "rules": [
            "required"
          ]
        }
      },
      {
        "key": "amount",
        "label": "Amount",
        "type": "number",
        "required": true,
        "placeholder": "",
        "validation": {
          "rules": [
            "required",
            "number >= 0"
          ]
        }
      }
    ],
    "values": {
      "id": "b1",
      "employee_id": "1",
      "type": "Joining Bonus",
      "reason": "Welcome bonus",
      "pay_month": "Dec 2026",
      "amount": 5000,
      "status": "Approved"
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"hr.bonuses.create"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

#### C17.8 Create Bonus Record

`POST https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/bonuses`

- Screens: HR Management - Appraisals & Bonus
- Permission: `hr.bonuses.create` · Roles: A (all), H (hr)

| Body field | Type | Required | Rules |
|---|---|---|---|
| `employee_id` | string | no | - |
| `type` | string | yes | required |
| `reason` | string | yes | required |
| `pay_month` | string | yes | required |
| `amount` | number | yes | required; number >= 0 |

Request body:
```json
{
  "employee_id": "1",
  "type": "Joining Bonus",
  "reason": "Welcome bonus",
  "pay_month": "Dec 2026",
  "amount": 5000
}
```

Response 201:
```json
{
  "success": true,
  "code": "CREATED",
  "message": "Created",
  "data": {
    "item": {
      "id": "b1",
      "employee_id": "1",
      "type": "Joining Bonus",
      "reason": "Welcome bonus",
      "pay_month": "Dec 2026",
      "amount": 5000,
      "status": "Approved",
      "actions": [
        "approve"
      ]
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"hr.bonuses.create"}`
- **422** `{"success":false,"code":"VALIDATION_ERROR","message":"Please fix the highlighted fields.","data":null,"errors":{"type":["Type is required."],"reason":["Reason is required."]}}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

#### C17.9 Approve bonus

`POST https://crm.renewhairandskincare.com/api/employee/{role_id}/hr/bonuses/{id}/approve`

- Screens: HR Management - Appraisals & Bonus
- Permission: `hr.bonuses.approve` · Roles: A (all)

Path: `id` (Bonus id)

| Body field | Type | Required | Rules |
|---|---|---|---|
| `remarks` | string | no | - |

Request body:
```json
{
  "remarks": ""
}
```

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "Done",
  "data": {
    "item": {
      "id": "b1",
      "employee_id": "1",
      "type": "Joining Bonus",
      "reason": "Welcome bonus",
      "pay_month": "Dec 2026",
      "amount": 5000,
      "status": "Approved",
      "actions": [
        "view"
      ]
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"hr.bonuses.approve"}`
- **404** `{"success":false,"code":"NOT_FOUND","message":"Record not found.","data":null,"errors":null}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

---

### C18. Franchise

| Method | Path | Name | Permission | Roles (scope) |
|---|---|---|---|---|
| GET | `/{r}/franchises` | List Franchises | `franchises.list` | A (all) |
| GET | `/{r}/franchises/{id}` | View Franchise | `franchises.view` | A (all) |
| DELETE | `/{r}/franchises/{id}` | Delete Franchise | `franchises.delete` | A (all) |

`{r}` = `{role_id}`. Roles: A Admin · M Manager · H HR · T Telecaller · S Staff.

#### C18.1 List Franchises

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/franchises`

- Screens: Franchise, Franchise Detail
- Permission: `franchises.list` · Roles: A (all)

Query: `page` (number (default 1)), `per_page` (number (default 20, max 100)), `search` (string), `sort` (string (field name, e.g. created_at)), `order` (asc\|desc (default desc)), `status` (Active\|Pending\|Inactive), `city` (string), `state` (string)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "items": [
      {
        "id": "4",
        "code": "FR04",
        "name": "Tiruppur",
        "owner_company": "renew plus",
        "owner_name": "pooja",
        "city": "Tiruppur",
        "state": "Tamil Nadu",
        "status": "Active",
        "total_sales": 0,
        "renew_share": 0,
        "franchise_share_pct": 70,
        "company_share_pct": 30,
        "effective_from": "2026-11-19",
        "agreement_start": "2026-11-19",
        "agreement_end": "2029-11-18",
        "phone": "9876500011",
        "email": "tiruppur@renew.com",
        "gst": "33ABCDE1234F1Z5",
        "employees": 0,
        "actions": [
          "view",
          "delete"
        ]
      }
    ],
    "stats": [
      {
        "key": "total",
        "label": "Franchises",
        "value": 37,
        "icon": "map",
        "tone": "blue",
        "filled": true
      },
      {
        "key": "active",
        "label": "Active",
        "value": 12,
        "icon": "check",
        "tone": "green",
        "filled": true
      },
      {
        "key": "pending",
        "label": "Pending",
        "value": 9,
        "icon": "refresh",
        "tone": "amber",
        "filled": true
      }
    ],
    "filters": [
      {
        "key": "status",
        "label": "Status",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All status"
          },
          {
            "value": "Active",
            "label": "Active",
            "count": 12
          },
          {
            "value": "Pending",
            "label": "Pending",
            "count": 7
          },
          {
            "value": "Inactive",
            "label": "Inactive",
            "count": 3
          }
        ]
      },
      {
        "key": "city",
        "label": "City",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All cities"
          }
        ],
        "note": "options are loaded from the server"
      },
      {
        "key": "state",
        "label": "State",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All states"
          }
        ],
        "note": "options are loaded from the server"
      }
    ],
    "tabs": [],
    "capabilities": {
      "create": false,
      "edit": false,
      "delete": true,
      "export": false
    }
  },
  "meta": {
    "pagination": {
      "page": 1,
      "per_page": 20,
      "total": 37,
      "total_pages": 2,
      "has_more": true
    }
  },
  "errors": null
}
```

Search + filter + sort + page: `GET https://crm.renewhairandskincare.com/api/employee/{role_id}/franchises?search=a&status=Active&sort=created_at&order=desc&page=1&per_page=10` → same shape, `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 10,
    "total": 1,
    "total_pages": 1,
    "has_more": false
  }
}
```

Empty list: `items: []` and `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 20,
    "total": 0,
    "total_pages": 0,
    "has_more": false
  }
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"franchises.list"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | all | ["view","delete"] | {"create":false,"edit":false,"delete":true,"export":false} | - |

#### C18.2 View Franchise

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/franchises/{id}`

- Screens: Franchise, Franchise Detail
- Permission: `franchises.view` · Roles: A (all)

Path: `id` (Franchise id)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "item": {
      "id": "4",
      "code": "FR04",
      "name": "Tiruppur",
      "owner_company": "renew plus",
      "owner_name": "pooja",
      "city": "Tiruppur",
      "state": "Tamil Nadu",
      "status": "Active",
      "total_sales": 0,
      "renew_share": 0,
      "franchise_share_pct": 70,
      "company_share_pct": 30,
      "effective_from": "2026-11-19",
      "agreement_start": "2026-11-19",
      "agreement_end": "2029-11-18",
      "phone": "9876500011",
      "email": "tiruppur@renew.com",
      "gst": "33ABCDE1234F1Z5",
      "employees": 0,
      "actions": [
        "view",
        "delete"
      ]
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"franchises.view"}`
- **404** `{"success":false,"code":"NOT_FOUND","message":"Record not found.","data":null,"errors":null}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | all | ["view","delete"] | - | - |

#### C18.3 Delete Franchise

`DELETE https://crm.renewhairandskincare.com/api/employee/{role_id}/franchises/{id}`

- Screens: Franchise, Franchise Detail
- Permission: `franchises.delete` · Roles: A (all)
- 409 example: "This franchise still has 3 employees."

Path: `id` (Franchise id)

Response 200:
```json
{
  "success": true,
  "code": "DELETED",
  "message": "Deleted",
  "data": {
    "id": "4",
    "deleted": true
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"franchises.delete"}`
- **404** `{"success":false,"code":"NOT_FOUND","message":"Record not found.","data":null,"errors":null}`
- **409** `{"success":false,"code":"CONFLICT","message":"This franchise still has 3 employees.","data":null,"errors":null}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

---

### C19. Branch

| Method | Path | Name | Permission | Roles (scope) |
|---|---|---|---|---|
| GET | `/{r}/branches` | List Branches | `branches.list` | A (all), M (branch) |
| GET | `/{r}/branches/{id}` | View Branch | `branches.view` | A (all), M (branch) |
| DELETE | `/{r}/branches/{id}` | Delete Branch | `branches.delete` | A (all) |

`{r}` = `{role_id}`. Roles: A Admin · M Manager · H HR · T Telecaller · S Staff.

#### C19.1 List Branches

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/branches`

- Screens: Branch, Branch Detail
- Permission: `branches.list` · Roles: A (all), M (branch)

Query: `page` (number (default 1)), `per_page` (number (default 20, max 100)), `search` (string), `sort` (string (field name, e.g. created_at)), `order` (asc\|desc (default desc)), `status` (Active\|Inactive), `city` (string), `state` (string)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "items": [
      {
        "id": "9",
        "code": "BR09",
        "name": "R.S puram",
        "head": "Renew plus",
        "city": "R.S Puram",
        "state": "Tamil Nadu",
        "phone": "805690111",
        "email": "rspuram@renew.com",
        "address": "D.No. 36/21A, 4th Floor, Ashirwad Complex, Diwan Bahadur Rd, R.S. Puram, Coimbatore 641002",
        "opened": "2026-11-19",
        "status": "Active",
        "customers": 0,
        "employees": 2,
        "monthly_sales": 0,
        "actions": [
          "view",
          "delete"
        ]
      }
    ],
    "stats": [
      {
        "key": "total",
        "label": "Branches",
        "value": 37,
        "icon": "building",
        "tone": "blue",
        "filled": true
      },
      {
        "key": "active",
        "label": "Active",
        "value": 12,
        "icon": "check",
        "tone": "green",
        "filled": true
      },
      {
        "key": "inactive",
        "label": "Inactive",
        "value": 9,
        "icon": "alert",
        "tone": "red",
        "filled": true
      }
    ],
    "filters": [
      {
        "key": "status",
        "label": "Status",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All status"
          },
          {
            "value": "Active",
            "label": "Active",
            "count": 12
          },
          {
            "value": "Inactive",
            "label": "Inactive",
            "count": 7
          }
        ]
      },
      {
        "key": "city",
        "label": "City",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All cities"
          }
        ],
        "note": "options are loaded from the server"
      },
      {
        "key": "state",
        "label": "State",
        "type": "select",
        "icon": "filter",
        "value": "all",
        "options": [
          {
            "value": "all",
            "label": "All states"
          }
        ],
        "note": "options are loaded from the server"
      }
    ],
    "tabs": [],
    "capabilities": {
      "create": false,
      "edit": false,
      "delete": true,
      "export": false
    }
  },
  "meta": {
    "pagination": {
      "page": 1,
      "per_page": 20,
      "total": 37,
      "total_pages": 2,
      "has_more": true
    }
  },
  "errors": null
}
```

Search + filter + sort + page: `GET https://crm.renewhairandskincare.com/api/employee/{role_id}/branches?search=a&status=Active&sort=created_at&order=desc&page=1&per_page=10` → same shape, `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 10,
    "total": 1,
    "total_pages": 1,
    "has_more": false
  }
}
```

Empty list: `items: []` and `meta.pagination`:
```json
{
  "pagination": {
    "page": 1,
    "per_page": 20,
    "total": 0,
    "total_pages": 0,
    "has_more": false
  }
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"branches.list"}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | all | ["view","delete"] | {"create":false,"edit":false,"delete":true,"export":false} | - |
| manager | branch | ["view"] | {"create":false,"edit":false,"delete":false,"export":false} | monthly_sales |

#### C19.2 View Branch

`GET https://crm.renewhairandskincare.com/api/employee/{role_id}/branches/{id}`

- Screens: Branch, Branch Detail
- Permission: `branches.view` · Roles: A (all), M (branch)

Path: `id` (Branch id)

Response 200:
```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "item": {
      "id": "9",
      "code": "BR09",
      "name": "R.S puram",
      "head": "Renew plus",
      "city": "R.S Puram",
      "state": "Tamil Nadu",
      "phone": "805690111",
      "email": "rspuram@renew.com",
      "address": "D.No. 36/21A, 4th Floor, Ashirwad Complex, Diwan Bahadur Rd, R.S. Puram, Coimbatore 641002",
      "opened": "2026-11-19",
      "status": "Active",
      "customers": 0,
      "employees": 2,
      "monthly_sales": 0,
      "actions": [
        "view",
        "delete"
      ]
    }
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"branches.view"}`
- **404** `{"success":false,"code":"NOT_FOUND","message":"Record not found.","data":null,"errors":null}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

Role differences:

| Role | Scope | `actions` | `capabilities` | Hidden fields |
|---|---|---|---|---|
| admin | all | ["view","delete"] | - | - |
| manager | branch | ["view"] | - | monthly_sales |

#### C19.3 Delete Branch

`DELETE https://crm.renewhairandskincare.com/api/employee/{role_id}/branches/{id}`

- Screens: Branch, Branch Detail
- Permission: `branches.delete` · Roles: A (all)
- 409 example: "This branch still has 2 employees."

Path: `id` (Branch id)

Response 200:
```json
{
  "success": true,
  "code": "DELETED",
  "message": "Deleted",
  "data": {
    "id": "9",
    "deleted": true
  },
  "meta": {},
  "errors": null
}
```

Errors:
- **401** `{"success":false,"code":"UNAUTHENTICATED","message":"Token missing, expired or invalid.","data":null,"errors":null}`
- **403** `{"success":false,"code":"FORBIDDEN","message":"Your role cannot do this.","data":null,"errors":null,"required_permission":"branches.delete"}`
- **404** `{"success":false,"code":"NOT_FOUND","message":"Record not found.","data":null,"errors":null}`
- **409** `{"success":false,"code":"CONFLICT","message":"This branch still has 2 employees.","data":null,"errors":null}`
- **500** `{"success":false,"code":"SERVER_ERROR","message":"Something went wrong. Please try again.","data":null,"errors":null}`

---

## D. Role guide

What each role sees in the app and may call. Anything not listed returns **403**.

### D1. Admin (`admin`)

- Detected from: role text contains admin / owner / director / ceo / founder / super
- Record scope: Whole company (all branches and franchises)
- Drawer menu: Lead Management (`leadManagement`), TeleCaller (`teleCaller`), Appointment (`appointment`), Customer Management (`customerManagement`), HR Management (`hrManagement`), Franchise Management (`franchiseManagement`), Branch Management (`branchManagement`)
- Screens (30): Splash, Login, Dashboard (MainTabs), Profile, Notifications, Attendance History, Home - Mark attendance, Approvals, Leads, Add / Edit Lead, Follow-ups, Follow-up Detail, Call Center, Appointments, Add Appointment, Customers, Add Treatment, HR Management - Employees, HR Management - Attendance, HR Management - Leave & Permission, HR Management - Recruitment, HR Management - Payroll, HR Management - Appraisals & Bonus, HR Management - Tasks & Tracking, Employee Detail, Franchise, Franchise Detail, Branch, Branch Detail, Module / Section pages
- Dashboard widgets: titleAdmin, approvalHub, kpiAdmin, teamAttendance, dashboardStats, revenueHeader, revenueOverview, leadSources, walkIns, callCenter, stockAlerts, quickAdmin
- Callable endpoints: **78** of 78; forbidden: **0**

| Method | Path | Name | Scope | Row actions | Hidden fields |
|---|---|---|---|---|---|
| POST | `auth/login` | Login | public | - | - |
| POST | `auth/logout` | Logout | own | - | - |
| GET | `auth/bootstrap` | Bootstrap (restore session) | own | - | - |
| POST | `auth/refresh` | Refresh token | public | - | - |
| GET | `/{r}/profile` | Get my profile | own | ["view","edit"] | - |
| PUT | `/{r}/profile` | Update my profile | own | - | - |
| GET | `/{r}/dashboard` | Get dashboard | all | ["view"] | - |
| GET | `/{r}/notifications` | List notifications | own | ["read"] | - |
| PATCH | `/{r}/notifications/{id}/read` | Mark notification read | own | - | - |
| POST | `/{r}/notifications/read-all` | Mark all read | own | - | - |
| GET | `/{r}/approvals` | List approvals | all | ["approve","reject"] | - |
| POST | `/{r}/approvals/{id}/approve` | Approve request | all | - | - |
| POST | `/{r}/approvals/{id}/reject` | Reject request | all | - | - |
| GET | `/{r}/attendance/today` | Today attendance | own | ["view"] | - |
| POST | `/{r}/attendance/check-in` | Check in | own | - | - |
| POST | `/{r}/attendance/check-out` | Check out | own | - | - |
| GET | `/{r}/attendance/history` | My attendance history | own | ["view"] | - |
| GET | `/{r}/leads` | List Leads | all | ["view","edit","delete"] | - |
| GET | `/{r}/leads/form` | Lead form schema | all | - | - |
| GET | `/{r}/leads/{id}` | View Lead | all | ["view","edit","delete"] | - |
| POST | `/{r}/leads` | Create Lead | all | - | - |
| PUT | `/{r}/leads/{id}` | Update Lead | all | - | - |
| DELETE | `/{r}/leads/{id}` | Delete Lead | all | - | - |
| GET | `/{r}/leads/options` | Lead dropdown options | all | - | - |
| GET | `/{r}/leads/stats` | Lead statistics | all | - | - |
| GET | `/{r}/follow-ups` | List follow-ups | all | ["view","notes"] | - |
| GET | `/{r}/follow-ups/stats` | Follow-up statistics | all | - | - |
| GET | `/{r}/follow-ups/{id}` | Follow-up detail with notes | all | ["view","notes"] | - |
| POST | `/{r}/follow-ups/{id}/notes` | Add call note / update follow-up | all | - | - |
| GET | `/{r}/calls` | List calls | all | [] | - |
| GET | `/{r}/calls/summary` | Call summary (last 30 days) | all | ["view"] | - |
| GET | `/{r}/calls/{id}/recording` | Call recording URL | all | - | - |
| GET | `/{r}/appointments` | List Appointments | all | ["view","edit","delete"] | - |
| GET | `/{r}/appointments/form` | Appointment form schema | all | - | - |
| GET | `/{r}/appointments/{id}` | View Appointment | all | ["view","edit","delete"] | - |
| POST | `/{r}/appointments` | Create Appointment | all | - | - |
| PUT | `/{r}/appointments/{id}` | Update Appointment | all | - | - |
| DELETE | `/{r}/appointments/{id}` | Delete Appointment | all | - | - |
| GET | `/{r}/customers` | List Customers | all | ["view","treatments"] | - |
| GET | `/{r}/customers/{id}` | View Customer | all | ["view","treatments"] | - |
| POST | `/{r}/customers/{id}/treatments` | Start treatment (bill) | all | - | - |
| GET | `/{r}/hr/employees` | List Employees | all | ["view"] | - |
| GET | `/{r}/hr/employees/{id}` | View Employee | all | ["view"] | - |
| GET | `/{r}/hr/employees/{id}/profile` | Employee profile + salary | all | ["view"] | - |
| GET | `/{r}/hr/employees/{id}/attendance` | Employee attendance | all | [] | - |
| GET | `/{r}/hr/employees/{id}/payslips` | Employee payslips | all | [] | - |
| GET | `/{r}/hr/employees/{id}/leaves` | Employee leaves + balances | all | ["approve","reject"] | - |
| GET | `/{r}/hr/employees/{id}/appraisals` | Employee appraisals + bonuses | all | ["approve","release"] | - |
| GET | `/{r}/hr/employees/{id}/tasks` | Employee tasks | all | [] | - |
| GET | `/{r}/hr/attendance` | Team attendance for a day | all | [] | - |
| GET | `/{r}/hr/leave-requests` | List Leave Records | all | ["approve","reject"] | - |
| POST | `/{r}/hr/leave-requests/{id}/approve` | Approve leave request | all | - | - |
| POST | `/{r}/hr/leave-requests/{id}/reject` | Reject leave request | all | - | - |
| GET | `/{r}/hr/manpower-requests` | List Manpower Requests | all | ["approve","reject"] | - |
| GET | `/{r}/hr/manpower-requests/form` | Manpower Request form schema | all | - | - |
| POST | `/{r}/hr/manpower-requests` | Create Manpower Request | all | - | - |
| POST | `/{r}/hr/manpower-requests/{id}/approve` | Approve manpower request | all | - | - |
| POST | `/{r}/hr/manpower-requests/{id}/reject` | Reject manpower request | all | - | - |
| GET | `/{r}/hr/vacancies` | List Vacancies | all | [] | - |
| GET | `/{r}/hr/candidates` | List Candidates | all | ["edit"] | - |
| PUT | `/{r}/hr/candidates/{id}` | Update Candidate | all | - | - |
| GET | `/{r}/hr/payroll` | Payroll run for a month | all | [] | - |
| POST | `/{r}/hr/payroll/process` | Process payroll | all | - | - |
| GET | `/{r}/hr/appraisals` | List Appraisal Records | all | ["approve","release"] | - |
| GET | `/{r}/hr/appraisals/form` | Appraisal Record form schema | all | - | - |
| POST | `/{r}/hr/appraisals` | Create Appraisal Record | all | - | - |
| POST | `/{r}/hr/appraisals/{id}/approve` | Approve appraisal | all | - | - |
| POST | `/{r}/hr/appraisals/{id}/release` | Release appraisal | all | - | - |
| GET | `/{r}/hr/bonuses` | List Bonus Records | all | ["approve"] | - |
| GET | `/{r}/hr/bonuses/form` | Bonus Record form schema | all | - | - |
| POST | `/{r}/hr/bonuses` | Create Bonus Record | all | - | - |
| POST | `/{r}/hr/bonuses/{id}/approve` | Approve bonus | all | - | - |
| GET | `/{r}/franchises` | List Franchises | all | ["view","delete"] | - |
| GET | `/{r}/franchises/{id}` | View Franchise | all | ["view","delete"] | - |
| DELETE | `/{r}/franchises/{id}` | Delete Franchise | all | - | - |
| GET | `/{r}/branches` | List Branches | all | ["view","delete"] | - |
| GET | `/{r}/branches/{id}` | View Branch | all | ["view","delete"] | - |
| DELETE | `/{r}/branches/{id}` | Delete Branch | all | - | - |

### D2. Branch Manager (`manager`)

- Detected from: role text contains manager / branch head / head
- Record scope: Own branch only
- Drawer menu: Lead Management (`leadManagement`), TeleCaller (`teleCaller`), Appointment (`appointment`), Customer Management (`customerManagement`), Branch Management (`branchManagement`)
- Screens (20): Splash, Login, Dashboard (MainTabs), Profile, Notifications, Attendance History, Home - Mark attendance, Approvals, Leads, Add / Edit Lead, Follow-ups, Follow-up Detail, Call Center, Appointments, Add Appointment, Customers, Add Treatment, Branch, Branch Detail, Module / Section pages
- Dashboard widgets: titleManager, approvalHub, kpiManager, teamAttendance, dashboardStats, revenueHeader, revenueOverview, leadSources, walkIns, callCenter, stockAlerts, quickManager
- Callable endpoints: **44** of 78; forbidden: **34**

| Method | Path | Name | Scope | Row actions | Hidden fields |
|---|---|---|---|---|---|
| POST | `auth/login` | Login | public | - | - |
| POST | `auth/logout` | Logout | own | - | - |
| GET | `auth/bootstrap` | Bootstrap (restore session) | own | - | - |
| POST | `auth/refresh` | Refresh token | public | - | - |
| GET | `/{r}/profile` | Get my profile | own | ["view","edit"] | - |
| PUT | `/{r}/profile` | Update my profile | own | - | - |
| GET | `/{r}/dashboard` | Get dashboard | branch | ["view"] | - |
| GET | `/{r}/notifications` | List notifications | own | ["read"] | - |
| PATCH | `/{r}/notifications/{id}/read` | Mark notification read | own | - | - |
| POST | `/{r}/notifications/read-all` | Mark all read | own | - | - |
| GET | `/{r}/approvals` | List approvals | branch | ["approve","reject"] | - |
| POST | `/{r}/approvals/{id}/approve` | Approve request | branch | - | - |
| POST | `/{r}/approvals/{id}/reject` | Reject request | branch | - | - |
| GET | `/{r}/attendance/today` | Today attendance | own | ["view"] | - |
| POST | `/{r}/attendance/check-in` | Check in | own | - | - |
| POST | `/{r}/attendance/check-out` | Check out | own | - | - |
| GET | `/{r}/attendance/history` | My attendance history | own | ["view"] | - |
| GET | `/{r}/leads` | List Leads | branch | ["view","edit","delete"] | - |
| GET | `/{r}/leads/form` | Lead form schema | branch | - | - |
| GET | `/{r}/leads/{id}` | View Lead | branch | ["view","edit","delete"] | - |
| POST | `/{r}/leads` | Create Lead | branch | - | - |
| PUT | `/{r}/leads/{id}` | Update Lead | branch | - | - |
| DELETE | `/{r}/leads/{id}` | Delete Lead | branch | - | - |
| GET | `/{r}/leads/options` | Lead dropdown options | branch | - | - |
| GET | `/{r}/leads/stats` | Lead statistics | branch | - | - |
| GET | `/{r}/follow-ups` | List follow-ups | branch | ["view","notes"] | - |
| GET | `/{r}/follow-ups/stats` | Follow-up statistics | branch | - | - |
| GET | `/{r}/follow-ups/{id}` | Follow-up detail with notes | branch | ["view","notes"] | - |
| POST | `/{r}/follow-ups/{id}/notes` | Add call note / update follow-up | branch | - | - |
| GET | `/{r}/calls` | List calls | branch | [] | - |
| GET | `/{r}/calls/summary` | Call summary (last 30 days) | branch | ["view"] | - |
| GET | `/{r}/calls/{id}/recording` | Call recording URL | branch | - | - |
| GET | `/{r}/appointments` | List Appointments | branch | ["view","edit","delete"] | - |
| GET | `/{r}/appointments/form` | Appointment form schema | branch | - | - |
| GET | `/{r}/appointments/{id}` | View Appointment | branch | ["view","edit","delete"] | - |
| POST | `/{r}/appointments` | Create Appointment | branch | - | - |
| PUT | `/{r}/appointments/{id}` | Update Appointment | branch | - | - |
| DELETE | `/{r}/appointments/{id}` | Delete Appointment | branch | - | - |
| GET | `/{r}/customers` | List Customers | branch | ["view","treatments"] | - |
| GET | `/{r}/customers/{id}` | View Customer | branch | ["view","treatments"] | - |
| POST | `/{r}/customers/{id}/treatments` | Start treatment (bill) | branch | - | - |
| GET | `/{r}/hr/attendance` | Team attendance for a day | branch | [] | - |
| GET | `/{r}/branches` | List Branches | branch | ["view"] | monthly_sales |
| GET | `/{r}/branches/{id}` | View Branch | branch | ["view"] | monthly_sales |

### D3. HR (`hr`)

- Detected from: role text contains "hr" / human resource
- Record scope: All employees (HR data), no sales data
- Drawer menu: HR Management (`hrManagement`)
- Screens (17): Splash, Login, Dashboard (MainTabs), Profile, Notifications, Attendance History, Home - Mark attendance, Approvals, HR Management - Employees, HR Management - Attendance, HR Management - Leave & Permission, HR Management - Recruitment, HR Management - Payroll, HR Management - Appraisals & Bonus, HR Management - Tasks & Tracking, Employee Detail, Module / Section pages
- Dashboard widgets: titleHr, approvalHub, kpiHr, teamAttendance, quickHr
- Callable endpoints: **43** of 78; forbidden: **35**

| Method | Path | Name | Scope | Row actions | Hidden fields |
|---|---|---|---|---|---|
| POST | `auth/login` | Login | public | - | - |
| POST | `auth/logout` | Logout | own | - | - |
| GET | `auth/bootstrap` | Bootstrap (restore session) | own | - | - |
| POST | `auth/refresh` | Refresh token | public | - | - |
| GET | `/{r}/profile` | Get my profile | own | ["view","edit"] | - |
| PUT | `/{r}/profile` | Update my profile | own | - | - |
| GET | `/{r}/dashboard` | Get dashboard | hr | ["view"] | - |
| GET | `/{r}/notifications` | List notifications | own | ["read"] | - |
| PATCH | `/{r}/notifications/{id}/read` | Mark notification read | own | - | - |
| POST | `/{r}/notifications/read-all` | Mark all read | own | - | - |
| GET | `/{r}/approvals` | List approvals | hr | ["approve","reject"] | - |
| POST | `/{r}/approvals/{id}/approve` | Approve request | hr | - | - |
| POST | `/{r}/approvals/{id}/reject` | Reject request | hr | - | - |
| GET | `/{r}/attendance/today` | Today attendance | own | ["view"] | - |
| POST | `/{r}/attendance/check-in` | Check in | own | - | - |
| POST | `/{r}/attendance/check-out` | Check out | own | - | - |
| GET | `/{r}/attendance/history` | My attendance history | own | ["view"] | - |
| GET | `/{r}/hr/employees` | List Employees | hr | ["view"] | - |
| GET | `/{r}/hr/employees/{id}` | View Employee | hr | ["view"] | - |
| GET | `/{r}/hr/employees/{id}/profile` | Employee profile + salary | hr | ["view"] | - |
| GET | `/{r}/hr/employees/{id}/attendance` | Employee attendance | hr | [] | - |
| GET | `/{r}/hr/employees/{id}/payslips` | Employee payslips | hr | [] | - |
| GET | `/{r}/hr/employees/{id}/leaves` | Employee leaves + balances | hr | ["approve","reject"] | - |
| GET | `/{r}/hr/employees/{id}/appraisals` | Employee appraisals + bonuses | hr | ["release"] | - |
| GET | `/{r}/hr/employees/{id}/tasks` | Employee tasks | hr | [] | - |
| GET | `/{r}/hr/attendance` | Team attendance for a day | hr | [] | - |
| GET | `/{r}/hr/leave-requests` | List Leave Records | hr | ["approve","reject"] | - |
| POST | `/{r}/hr/leave-requests/{id}/approve` | Approve leave request | hr | - | - |
| POST | `/{r}/hr/leave-requests/{id}/reject` | Reject leave request | hr | - | - |
| GET | `/{r}/hr/manpower-requests` | List Manpower Requests | hr | [] | - |
| GET | `/{r}/hr/manpower-requests/form` | Manpower Request form schema | hr | - | - |
| POST | `/{r}/hr/manpower-requests` | Create Manpower Request | hr | - | - |
| GET | `/{r}/hr/vacancies` | List Vacancies | hr | [] | - |
| GET | `/{r}/hr/candidates` | List Candidates | hr | ["edit"] | - |
| PUT | `/{r}/hr/candidates/{id}` | Update Candidate | hr | - | - |
| GET | `/{r}/hr/payroll` | Payroll run for a month | hr | [] | - |
| GET | `/{r}/hr/appraisals` | List Appraisal Records | hr | ["release"] | - |
| GET | `/{r}/hr/appraisals/form` | Appraisal Record form schema | hr | - | - |
| POST | `/{r}/hr/appraisals` | Create Appraisal Record | hr | - | - |
| POST | `/{r}/hr/appraisals/{id}/release` | Release appraisal | hr | - | - |
| GET | `/{r}/hr/bonuses` | List Bonus Records | hr | [] | - |
| GET | `/{r}/hr/bonuses/form` | Bonus Record form schema | hr | - | - |
| POST | `/{r}/hr/bonuses` | Create Bonus Record | hr | - | - |

### D4. Telecaller (`telecaller`)

- Detected from: role text contains tele
- Record scope: Own assigned leads, follow-ups and calls
- Drawer menu: Lead Management (`leadManagement`), TeleCaller (`teleCaller`)
- Screens (13): Splash, Login, Dashboard (MainTabs), Profile, Notifications, Attendance History, Home - Mark attendance, Leads, Add / Edit Lead, Follow-ups, Follow-up Detail, Call Center, Module / Section pages
- Dashboard widgets: titleTele, kpiTele, leadSources, callCenter, quickTele
- Callable endpoints: **29** of 78; forbidden: **49**

| Method | Path | Name | Scope | Row actions | Hidden fields |
|---|---|---|---|---|---|
| POST | `auth/login` | Login | public | - | - |
| POST | `auth/logout` | Logout | own | - | - |
| GET | `auth/bootstrap` | Bootstrap (restore session) | own | - | - |
| POST | `auth/refresh` | Refresh token | public | - | - |
| GET | `/{r}/profile` | Get my profile | own | ["view","edit"] | - |
| PUT | `/{r}/profile` | Update my profile | own | - | - |
| GET | `/{r}/dashboard` | Get dashboard | assigned | ["view"] | - |
| GET | `/{r}/notifications` | List notifications | own | ["read"] | - |
| PATCH | `/{r}/notifications/{id}/read` | Mark notification read | own | - | - |
| POST | `/{r}/notifications/read-all` | Mark all read | own | - | - |
| GET | `/{r}/attendance/today` | Today attendance | own | ["view"] | - |
| POST | `/{r}/attendance/check-in` | Check in | own | - | - |
| POST | `/{r}/attendance/check-out` | Check out | own | - | - |
| GET | `/{r}/attendance/history` | My attendance history | own | ["view"] | - |
| GET | `/{r}/leads` | List Leads | assigned | ["view","edit","delete"] | - |
| GET | `/{r}/leads/form` | Lead form schema | assigned | - | - |
| GET | `/{r}/leads/{id}` | View Lead | assigned | ["view","edit","delete"] | - |
| POST | `/{r}/leads` | Create Lead | assigned | - | - |
| PUT | `/{r}/leads/{id}` | Update Lead | assigned | - | - |
| DELETE | `/{r}/leads/{id}` | Delete Lead | assigned | - | - |
| GET | `/{r}/leads/options` | Lead dropdown options | assigned | - | - |
| GET | `/{r}/leads/stats` | Lead statistics | assigned | - | - |
| GET | `/{r}/follow-ups` | List follow-ups | assigned | ["view","notes"] | - |
| GET | `/{r}/follow-ups/stats` | Follow-up statistics | assigned | - | - |
| GET | `/{r}/follow-ups/{id}` | Follow-up detail with notes | assigned | ["view","notes"] | - |
| POST | `/{r}/follow-ups/{id}/notes` | Add call note / update follow-up | assigned | - | - |
| GET | `/{r}/calls` | List calls | own | [] | - |
| GET | `/{r}/calls/summary` | Call summary (last 30 days) | own | ["view"] | - |
| GET | `/{r}/calls/{id}/recording` | Call recording URL | own | - | - |

### D5. Staff (`staff`)

- Detected from: any other role (doctor, receptionist, ...)
- Record scope: Own record + own branch appointments and customers
- Drawer menu: Appointment (`appointment`), Customer Management (`customerManagement`)
- Screens (12): Splash, Login, Dashboard (MainTabs), Profile, Notifications, Attendance History, Home - Mark attendance, Appointments, Add Appointment, Customers, Add Treatment, Module / Section pages
- Dashboard widgets: titleStaff, kpiStaff, walkIns, quickStaff
- Callable endpoints: **23** of 78; forbidden: **55**

| Method | Path | Name | Scope | Row actions | Hidden fields |
|---|---|---|---|---|---|
| POST | `auth/login` | Login | public | - | - |
| POST | `auth/logout` | Logout | own | - | - |
| GET | `auth/bootstrap` | Bootstrap (restore session) | own | - | - |
| POST | `auth/refresh` | Refresh token | public | - | - |
| GET | `/{r}/profile` | Get my profile | own | ["view","edit"] | - |
| PUT | `/{r}/profile` | Update my profile | own | - | - |
| GET | `/{r}/dashboard` | Get dashboard | own | ["view"] | - |
| GET | `/{r}/notifications` | List notifications | own | ["read"] | - |
| PATCH | `/{r}/notifications/{id}/read` | Mark notification read | own | - | - |
| POST | `/{r}/notifications/read-all` | Mark all read | own | - | - |
| GET | `/{r}/attendance/today` | Today attendance | own | ["view"] | - |
| POST | `/{r}/attendance/check-in` | Check in | own | - | - |
| POST | `/{r}/attendance/check-out` | Check out | own | - | - |
| GET | `/{r}/attendance/history` | My attendance history | own | ["view"] | - |
| GET | `/{r}/appointments` | List Appointments | branch | ["view","edit","delete"] | - |
| GET | `/{r}/appointments/form` | Appointment form schema | branch | - | - |
| GET | `/{r}/appointments/{id}` | View Appointment | branch | ["view","edit","delete"] | - |
| POST | `/{r}/appointments` | Create Appointment | branch | - | - |
| PUT | `/{r}/appointments/{id}` | Update Appointment | branch | - | - |
| DELETE | `/{r}/appointments/{id}` | Delete Appointment | branch | - | - |
| GET | `/{r}/customers` | List Customers | branch | ["view","treatments"] | - |
| GET | `/{r}/customers/{id}` | View Customer | branch | ["view","treatments"] | - |
| POST | `/{r}/customers/{id}/treatments` | Start treatment (bill) | branch | - | - |

---

## E. Permission keys and matrix

Keys follow `resource.action` (list, view, create, update, delete, approve, reject, status_update). Row `actions` and screen `capabilities` are the result of these permissions for the role (update → `edit`).

### E1. Drawer modules per role
| Module | admin | manager | hr | telecaller | staff |
|---|---|---|---|---|---|
| Lead Management | yes | yes | - | yes | - |
| TeleCaller | yes | yes | - | yes | - |
| Appointment | yes | yes | - | - | yes |
| Customer Management | yes | yes | - | - | yes |
| HR Management | yes | - | yes | - | - |
| Franchise Management | yes | - | - | - | - |
| Branch Management | yes | yes | - | - | - |

### E2. Dashboard widgets per role
| Widget | Type | admin | manager | hr | telecaller | staff |
|---|---|---|---|---|---|---|
| titleAdmin | SECTION_HEADER | yes | - | - | - | - |
| titleManager | SECTION_HEADER | - | yes | - | - | - |
| titleHr | SECTION_HEADER | - | - | yes | - | - |
| titleTele | SECTION_HEADER | - | - | - | yes | - |
| titleStaff | SECTION_HEADER | - | - | - | - | yes |
| approvalHub | APPROVAL_HUB | yes | yes | yes | - | - |
| kpiAdmin | KPI_STRIP | yes | - | - | - | - |
| kpiManager | KPI_STRIP | - | yes | - | - | - |
| kpiHr | KPI_STRIP | - | - | yes | - | - |
| kpiTele | KPI_STRIP | - | - | - | yes | - |
| kpiStaff | KPI_STRIP | - | - | - | - | yes |
| teamAttendance | TEAM_ATTENDANCE | yes | yes | yes | - | - |
| dashboardStats | BRANCH_INSIGHTS | yes | yes | - | - | - |
| revenueHeader | SECTION_HEADER | yes | yes | - | - | - |
| revenueOverview | REVENUE_OVERVIEW | yes | yes | - | - | - |
| leadSources | LEAD_SOURCES | yes | yes | - | yes | - |
| walkIns | WALKIN_SUMMARY | yes | yes | - | - | yes |
| callCenter | CALL_CENTER | yes | yes | - | yes | - |
| stockAlerts | STOCK_ALERTS | yes | yes | - | - | - |
| quickAdmin | QUICK_ACTIONS | yes | - | - | - | - |
| quickManager | QUICK_ACTIONS | - | yes | - | - | - |
| quickHr | QUICK_ACTIONS | - | - | yes | - | - |
| quickTele | QUICK_ACTIONS | - | - | - | yes | - |
| quickStaff | QUICK_ACTIONS | - | - | - | - | yes |

### E3. Permissions and scope
`-` means no access (403).

| Permission | admin | manager | hr | telecaller | staff | Endpoints |
|---|---|---|---|---|---|---|
| `appointments.create` | all | branch | - | - | branch | `POST appointments` |
| `appointments.delete` | all | branch | - | - | branch | `DELETE appointments/{id}` |
| `appointments.list` | all | branch | - | - | branch | `GET appointments` |
| `appointments.update` | all | branch | - | - | branch | `GET appointments/form`, `PUT appointments/{id}` |
| `appointments.view` | all | branch | - | - | branch | `GET appointments/{id}` |
| `approvals.approve` | all | branch | hr | - | - | `POST approvals/{id}/approve` |
| `approvals.list` | all | branch | hr | - | - | `GET approvals` |
| `approvals.reject` | all | branch | hr | - | - | `POST approvals/{id}/reject` |
| `attendance.create` | own | own | own | own | own | `POST attendance/check-in` |
| `attendance.list` | own | own | own | own | own | `GET attendance/history` |
| `attendance.update` | own | own | own | own | own | `POST attendance/check-out` |
| `attendance.view` | own | own | own | own | own | `GET attendance/today` |
| `auth.bootstrap` | own | own | own | own | own | `GET auth/bootstrap` |
| `auth.logout` | own | own | own | own | own | `POST auth/logout` |
| `branches.delete` | all | - | - | - | - | `DELETE branches/{id}` |
| `branches.list` | all | branch | - | - | - | `GET branches` |
| `branches.view` | all | branch | - | - | - | `GET branches/{id}` |
| `calls.list` | all | branch | - | own | - | `GET calls`, `GET calls/summary` |
| `calls.view` | all | branch | - | own | - | `GET calls/{id}/recording` |
| `customers.create` | all | branch | - | - | branch | `POST customers/{id}/treatments` |
| `customers.list` | all | branch | - | - | branch | `GET customers` |
| `customers.view` | all | branch | - | - | branch | `GET customers/{id}` |
| `dashboard.view` | all | branch | hr | assigned | own | `GET dashboard` |
| `followups.list` | all | branch | - | assigned | - | `GET follow-ups`, `GET follow-ups/stats` |
| `followups.update` | all | branch | - | assigned | - | `POST follow-ups/{id}/notes` |
| `followups.view` | all | branch | - | assigned | - | `GET follow-ups/{id}` |
| `franchises.delete` | all | - | - | - | - | `DELETE franchises/{id}` |
| `franchises.list` | all | - | - | - | - | `GET franchises` |
| `franchises.view` | all | - | - | - | - | `GET franchises/{id}` |
| `hr.appraisals.approve` | all | - | - | - | - | `POST hr/appraisals/{id}/approve` |
| `hr.appraisals.create` | all | - | hr | - | - | `GET hr/appraisals/form`, `POST hr/appraisals` |
| `hr.appraisals.list` | all | - | hr | - | - | `GET hr/appraisals` |
| `hr.appraisals.status_update` | all | - | hr | - | - | `POST hr/appraisals/{id}/release` |
| `hr.appraisals.view` | all | - | hr | - | - | `GET hr/employees/{id}/appraisals` |
| `hr.attendance.list` | all | branch | hr | - | - | `GET hr/attendance` |
| `hr.attendance.view` | all | - | hr | - | - | `GET hr/employees/{id}/attendance` |
| `hr.bonuses.approve` | all | - | - | - | - | `POST hr/bonuses/{id}/approve` |
| `hr.bonuses.create` | all | - | hr | - | - | `GET hr/bonuses/form`, `POST hr/bonuses` |
| `hr.bonuses.list` | all | - | hr | - | - | `GET hr/bonuses` |
| `hr.candidates.list` | all | - | hr | - | - | `GET hr/candidates` |
| `hr.candidates.update` | all | - | hr | - | - | `PUT hr/candidates/{id}` |
| `hr.employees.list` | all | - | hr | - | - | `GET hr/employees` |
| `hr.employees.view` | all | - | hr | - | - | `GET hr/employees/{id}`, `GET hr/employees/{id}/profile` |
| `hr.leave.approve` | all | - | hr | - | - | `POST hr/leave-requests/{id}/approve` |
| `hr.leave.reject` | all | - | hr | - | - | `POST hr/leave-requests/{id}/reject` |
| `hr.leave.view` | all | - | hr | - | - | `GET hr/employees/{id}/leaves` |
| `hr.leave_requests.list` | all | - | hr | - | - | `GET hr/leave-requests` |
| `hr.manpower_requests.create` | all | - | hr | - | - | `GET hr/manpower-requests/form`, `POST hr/manpower-requests` |
| `hr.manpower_requests.list` | all | - | hr | - | - | `GET hr/manpower-requests` |
| `hr.payroll.approve` | all | - | - | - | - | `POST hr/payroll/process` |
| `hr.payroll.list` | all | - | hr | - | - | `GET hr/payroll` |
| `hr.payroll.view` | all | - | hr | - | - | `GET hr/employees/{id}/payslips` |
| `hr.recruitment.approve` | all | - | - | - | - | `POST hr/manpower-requests/{id}/approve` |
| `hr.recruitment.reject` | all | - | - | - | - | `POST hr/manpower-requests/{id}/reject` |
| `hr.tasks.view` | all | - | hr | - | - | `GET hr/employees/{id}/tasks` |
| `hr.vacancies.list` | all | - | hr | - | - | `GET hr/vacancies` |
| `leads.create` | all | branch | - | assigned | - | `POST leads` |
| `leads.delete` | all | branch | - | assigned | - | `DELETE leads/{id}` |
| `leads.list` | all | branch | - | assigned | - | `GET leads`, `GET leads/options`, `GET leads/stats` |
| `leads.update` | all | branch | - | assigned | - | `GET leads/form`, `PUT leads/{id}` |
| `leads.view` | all | branch | - | assigned | - | `GET leads/{id}` |
| `notifications.list` | own | own | own | own | own | `GET notifications` |
| `notifications.update` | own | own | own | own | own | `PATCH notifications/{id}/read`, `POST notifications/read-all` |
| `profile.update` | own | own | own | own | own | `PUT profile` |
| `profile.view` | own | own | own | own | own | `GET profile` |

### E4. Field-level restrictions
| Entity | Field | Visible to |
|---|---|---|
| Employee | `monthly_gross` | admin, hr |
| Employee | `annual_ctc` | admin, hr |
| EmployeeProfile | `salary` | admin, hr |
| EmployeeProfile | `statutory` | admin, hr |
| PayrollLine | `gross` | admin, hr |
| PayrollLine | `bonus` | admin, hr |
| PayrollLine | `lop` | admin, hr |
| PayrollLine | `deductions` | admin, hr |
| PayrollLine | `net` | admin, hr |
| Branch | `monthly_sales` | admin |
| Franchise | `total_sales` | admin |
| Franchise | `renew_share` | admin |
| Franchise | `franchise_share_pct` | admin |
| Franchise | `company_share_pct` | admin |

Approvals: admin and manager decide leave, bill and product; HR decides leave only (`APPROVAL_RIGHTS` in `roles.ts`).

---

## F. Data model

Minimum fields and relationships the screens need (the table design is up to the backend).

### Lead

Relationships: belongs to a branch and a telecaller (employee); has many follow-ups

| Field | Type | Required on create | Description |
|---|---|---|---|
| `id` | string | - | Lead id |
| `name` | string | yes | Full name |
| `phone` | string | yes | 10 digit mobile |
| `pincode` | string | - | 6 digit pincode |
| `source` | string | yes | Lead source (see /leads/options) |
| `gender` | "male"\|"female"\|"other" | - | Gender |
| `service_category` | string | yes | Service the lead asked for |
| `service_request` | string | - | Free text request |
| `status` | "new"\|"contacted"\|"followUp"\|"converted"\|"lost" | yes | Lead status |
| `belongs_to` | "branch"\|"franchise" | yes | Owner type |
| `branch` | string | - | Branch name |
| `telecaller` | string | - | Assigned telecaller (name) |
| `address` | string | - | Address |
| `reason` | string | - | Reason / note |
| `created_at` | datetime | - | Created time (server) |
| `next_follow_up` | datetime | - | Next follow-up time |
| `contacted` | boolean | - | true once somebody called the lead |

```json
{
  "id": "21",
  "name": "Meena Devi",
  "phone": "9876501234",
  "pincode": "625001",
  "source": "Instagram",
  "gender": "female",
  "service_category": "Hair treatment",
  "service_request": "Hair fall consultation",
  "status": "followUp",
  "belongs_to": "branch",
  "branch": "Renew Madurai",
  "telecaller": "Sathya",
  "address": "KK Nagar, Madurai",
  "reason": "Wants evening slot",
  "created_at": "2026-12-05T10:15:00+05:30",
  "next_follow_up": "2026-12-08T11:00:00+05:30",
  "contacted": true
}
```

### FollowUp

Relationships: belongs to a lead; has many call notes

| Field | Type | Required on create | Description |
|---|---|---|---|
| `id` | string | - | Follow-up id |
| `lead_id` | string | - | Lead this follow-up belongs to |
| `name` | string | - | Lead name |
| `phone` | string | - | Lead phone |
| `source` | string | - | Lead source |
| `service_category` | string | - | Service |
| `branch` | string | - | Branch |
| `telecaller` | string | - | Telecaller |
| `type` | "call"\|"visit"\|"whatsapp" | yes | Follow-up type |
| `state` | "pending"\|"completed"\|"appointment" | - | State |
| `count` | number | - | Follow-ups already done for this lead |
| `date` | datetime | - | Planned follow-up time |
| `lead_status` | string | - | (detail only) Lead status text |
| `notes` | CallNote[] | - | (detail only) Call notes {id, author, at, text} |

```json
{
  "id": "f-77",
  "lead_id": "21",
  "name": "Meena Devi",
  "phone": "9876501234",
  "source": "Instagram",
  "service_category": "Hair treatment",
  "branch": "Renew Madurai",
  "telecaller": "Sathya",
  "type": "call",
  "state": "pending",
  "count": 2,
  "date": "2026-12-08T11:00:00+05:30"
}
```

### Appointment

Relationships: belongs to a branch and a doctor (employee); may become a customer

| Field | Type | Required on create | Description |
|---|---|---|---|
| `id` | string | - | Appointment id |
| `name` | string | yes | Customer name |
| `phone` | string | yes | Mobile |
| `email` | string | - | Email |
| `gender` | "male"\|"female"\|"other" | - | Gender |
| `age` | string | - | Age |
| `address` | string | - | Address |
| `pincode` | string | - | Pincode |
| `source` | string | - | Lead source |
| `date` | date | yes | YYYY-MM-DD |
| `time` | string | yes | 24h HH:mm |
| `branch` | string | yes | Branch |
| `doctor` | string | yes | Doctor name |
| `notes` | string | - | Notes |
| `treatment` | string | - | Visit purpose |
| `amount` | number | - | Bill amount (rupees, after consultation) |
| `payment` | "pending"\|"paid" | - | Payment state |
| `status` | "scheduled"\|"consultation"\|"awaitingTerms"\|"converted"\|"cancelled" | - | Status |

```json
{
  "id": "ap-31",
  "name": "Karthik Raj",
  "phone": "9765432109",
  "email": "karthik@example.com",
  "gender": "male",
  "age": "29",
  "address": "Anna Nagar, Chennai",
  "pincode": "600040",
  "source": "Walk-in",
  "date": "2026-12-08",
  "time": "11:30",
  "branch": "Chennai Renew +",
  "doctor": "Dr. Raja",
  "notes": "",
  "treatment": "Hair consultation",
  "amount": 1500,
  "payment": "pending",
  "status": "scheduled"
}
```

### Customer

Relationships: belongs to a branch; has many appointments; has one current treatment with many sittings

| Field | Type | Required on create | Description |
|---|---|---|---|
| `id` | string | - | Customer id |
| `name` | string | - | Name |
| `phone` | string | - | Mobile |
| `email` | string | - | Email |
| `gender` | "male"\|"female"\|"other" | - | Gender |
| `age` | number | - | Age |
| `address` | string | - | Address |
| `pincode` | string | - | Pincode |
| `branch` | string | - | Branch |
| `segment` | "new"\|"regular"\|"vip" | - | Segment |
| `preferred_service` | string | - | Preferred service |
| `joined` | date | - | Joined (YYYY-MM-DD) |
| `visits` | number | - | Visit count |
| `last_visit` | date | - | Last visit |
| `total_amount` | number | - | Total billed (rupees) |
| `balance_amount` | number | - | Balance due (rupees) |
| `status` | "active"\|"inactive" | - | Status |
| `treatment` | CurrentTreatment | - | {name, paid, total, sittings[{no,date,time,status,doctor}]} |

```json
{
  "id": "c-12",
  "name": "Kowsika",
  "phone": "7010247721",
  "email": "kowsika@example.com",
  "gender": "female",
  "age": 31,
  "address": "RS Puram, Coimbatore",
  "pincode": "641002",
  "branch": "Madurai Renew +",
  "segment": "regular",
  "preferred_service": "Hair treatment",
  "joined": "2026-10-02",
  "visits": 6,
  "last_visit": "2026-12-04",
  "total_amount": 24000,
  "balance_amount": 6000,
  "status": "active",
  "treatment": {
    "name": "PRP Hair Therapy",
    "paid": 18000,
    "total": 24000,
    "sittings": [
      {
        "no": 1,
        "date": "2026-11-20",
        "time": "11:00 AM",
        "status": "completed",
        "doctor": "Dr. Raja"
      },
      {
        "no": 2,
        "date": "2026-12-11",
        "time": "11:00 AM",
        "status": "upcoming"
      }
    ]
  }
}
```

### Employee

Relationships: belongs to a branch; has many attendance days, leave records, payslips, appraisals, bonuses, tasks

| Field | Type | Required on create | Description |
|---|---|---|---|
| `id` | string | - | Employee id |
| `code` | string | - | Employee code (RNG-EMP-xxxx) |
| `name` | string | - | Full name |
| `designation` | string | - | Designation |
| `department` | string | - | Department |
| `branch` | string | - | Branch |
| `mobile` | string | - | Mobile |
| `joined` | date | - | Joining date |
| `monthly_gross` | number | - | Monthly gross (rupees) - admin/hr only |
| `annual_ctc` | number | - | Annual CTC (rupees) - admin/hr only |
| `status` | "Active"\|"Onboarding"\|"On | - | Notice" Status |

```json
{
  "id": "2",
  "code": "RNG-EMP-1008",
  "name": "Raja sathyavan.S",
  "designation": "Doctor",
  "department": "Operations",
  "branch": "Renew Madurai",
  "mobile": "8526707525",
  "joined": "2026-12-01",
  "monthly_gross": 18000,
  "annual_ctc": 235980,
  "status": "Onboarding"
}
```

### EmployeeProfile

| Field | Type | Required on create | Description |
|---|---|---|---|
| `gender` | string | - |  |
| `dob` | date | - |  |
| `blood_group` | string | - |  |
| `secondary_mobile` | string | - |  |
| `email` | string | - |  |
| `emergency` | string | - |  |
| `address` | string | - |  |
| `employment_type` | string | - |  |
| `reporting_to` | string | - |  |
| `referral` | {source, | - | referredBy, referrerMobile} |
| `statutory` | {pan, | - | aadhaar(masked), uan, bank, accountNo(masked), ifsc} |
| `kyc` | [{name,size}] | - |  |
| `salary` | SalaryLine[] | - | {label, monthly, kind} |

```json
{
  "gender": "Male",
  "dob": "1996-04-12",
  "blood_group": "B+",
  "secondary_mobile": "9000011111",
  "email": "raja@renew.com",
  "emergency": "Mother - 9000022222",
  "address": "Madurai",
  "employment_type": "Full time",
  "reporting_to": "Thirumurugan",
  "referral": {
    "source": "Employee",
    "referred_by": "Varnalakshmi",
    "referrer_mobile": "8656565656"
  },
  "statutory": {
    "pan": "ABCDE****F",
    "aadhaar": "XXXX XXXX 4321",
    "uan": "1012345678",
    "bank": "HDFC Bank",
    "account_no": "XXXXXX7890",
    "ifsc": "HDFC0001234"
  },
  "kyc": [
    {
      "name": "Aadhaar.pdf",
      "size": "1.2 MB"
    }
  ],
  "salary": [
    {
      "label": "Basic",
      "monthly": 9000,
      "kind": "earning"
    },
    {
      "label": "HRA",
      "monthly": 3600,
      "kind": "earning"
    },
    {
      "label": "PF",
      "monthly": 1080,
      "kind": "deduction"
    }
  ]
}
```

### AttendanceDay

| Field | Type | Required on create | Description |
|---|---|---|---|
| `date` | date | - |  |
| `day` | string | - | (Mon..Sun) |
| `dd` | string | - | day of month |
| `check_in` | string | - | HH:mm |
| `check_out` | string | - | HH:mm |
| `hours` | string | - |  |
| `status` | "Present"\|"Late"\|"Half | - | Day"\|"Absent"\|"On Leave" |
| `remarks` | string | - |  |

```json
{
  "date": "2026-12-07",
  "day": "Mon",
  "dd": "07",
  "check_in": "09:42",
  "check_out": "18:10",
  "hours": "8h 28m",
  "status": "Present",
  "remarks": ""
}
```

### TeamAttendance

| Field | Type | Required on create | Description |
|---|---|---|---|
| `employee` | Employee | - |  |
| `status` | "Present"\|"Late"\|"Half | - | Day"\|"Absent"\|"On Leave" |
| `check_in` | string | - |  |
| `check_out` | string | - |  |
| `hours` | string | - |  |

```json
{
  "employee": {
    "id": "2",
    "code": "RNG-EMP-1008",
    "name": "Raja sathyavan.S",
    "designation": "Doctor",
    "branch": "Renew Madurai"
  },
  "status": "Late",
  "check_in": "10:12",
  "check_out": "-",
  "hours": "-"
}
```

### LeaveRecord

Relationships: belongs to an employee

| Field | Type | Required on create | Description |
|---|---|---|---|
| `id` | string | - |  |
| `req_no` | string | - | Request no (LV-2026-0008) |
| `employee_id` | string | - | Employee |
| `kind` | "Leave"\|"Permission"\|"Notice" | yes | Kind |
| `type` | string | yes | Leave type (Casual Leave...) |
| `from` | date | yes | From |
| `to` | date | yes | To |
| `duration` | string | - | Duration text (2 days) |
| `reason` | string | yes | Reason |
| `status` | "Pending"\|"Approved"\|"Rejected" | - | Status |

```json
{
  "id": "r2",
  "req_no": "LV-2026-0008",
  "employee_id": "4",
  "kind": "Leave",
  "type": "Casual Leave",
  "from": "2026-12-12",
  "to": "2026-12-13",
  "duration": "2 days",
  "reason": "Family function",
  "status": "Pending"
}
```

### LeaveBalance

| Field | Type | Required on create | Description |
|---|---|---|---|
| `label` | string | - |  |
| `used` | number | - |  |
| `total` | number | - |  |

```json
{
  "label": "Casual Leave",
  "used": 1,
  "total": 12
}
```

### ManpowerRequest

| Field | Type | Required on create | Description |
|---|---|---|---|
| `id` | string | - |  |
| `req_no` | string | - |  |
| `designation` | string | yes |  |
| `branch` | string | yes |  |
| `department` | string | yes |  |
| `positions` | number | yes |  |
| `budget_min` | number | yes |  |
| `budget_max` | number | yes |  |
| `monthly_total` | number | - |  |
| `requested_by` | string | - |  |
| `status` | "Pending"\|"Approved"\|"Rejected" | - |  |

```json
{
  "id": "m3",
  "req_no": "MR-2026-0003",
  "designation": "Doctor",
  "branch": "Chennai",
  "department": "Clinical",
  "positions": 2,
  "budget_min": 50000,
  "budget_max": 60000,
  "monthly_total": 120000,
  "requested_by": "Sathya",
  "status": "Pending"
}
```

### Vacancy

| Field | Type | Required on create | Description |
|---|---|---|---|
| `id` | string | - |  |
| `title` | string | - |  |
| `branch` | string | - |  |
| `positions` | number | - |  |
| `applicants` | number | - |  |
| `posted` | date | - |  |
| `portals` | string[] | - |  |

```json
{
  "id": "v1",
  "title": "SEO Executive",
  "branch": "Renew Madurai",
  "positions": 1,
  "applicants": 1,
  "posted": "2026-12-02",
  "portals": [
    "LinkedIn",
    "Naukri"
  ]
}
```

### Candidate

| Field | Type | Required on create | Description |
|---|---|---|---|
| `id` | string | - |  |
| `name` | string | - |  |
| `role` | string | - |  |
| `source` | string | - |  |
| `experience` | string | - |  |
| `mobile` | string | - |  |
| `stage` | "Applied"\|"Screening"\|"Interview"\|"Offer" | - |  |

```json
{
  "id": "c1",
  "name": "Divya Lakshmi",
  "role": "SEO Executive",
  "source": "LinkedIn",
  "experience": "2 yrs",
  "mobile": "9876543210",
  "stage": "Interview"
}
```

### PayrollLine

| Field | Type | Required on create | Description |
|---|---|---|---|
| `employee` | Employee | - |  |
| `paid_days` | number | - |  |
| `working_days` | number | - |  |
| `gross` | number | - |  |
| `bonus` | number | - |  |
| `lop` | number | - |  |
| `deductions` | number | - |  |
| `net` | number | - |  |

```json
{
  "employee": {
    "id": "2",
    "code": "RNG-EMP-1008",
    "name": "Raja sathyavan.S",
    "designation": "Doctor",
    "branch": "Renew Madurai"
  },
  "paid_days": 26,
  "working_days": 26,
  "gross": 18000,
  "bonus": 0,
  "lop": 0,
  "deductions": 1980,
  "net": 16020
}
```

### Payslip

| Field | Type | Required on create | Description |
|---|---|---|---|
| `id` | string | - |  |
| `month` | string | - | (Dec 2026) |
| `paid_days` | number | - |  |
| `gross` | number | - |  |
| `deductions` | number | - |  |
| `net` | number | - |  |
| `status` | "Paid"\|"Draft" | - |  |

```json
{
  "id": "ps-1",
  "month": "Nov 2026",
  "paid_days": 30,
  "gross": 18000,
  "deductions": 1980,
  "net": 16020,
  "status": "Paid"
}
```

### AppraisalRecord

Relationships: belongs to an employee

| Field | Type | Required on create | Description |
|---|---|---|---|
| `id` | string | - |  |
| `employee_id` | string | - |  |
| `cycle` | string | yes |  |
| `rating` | number | yes | (1-5) |
| `kpi` | number | yes | (0-100) |
| `increment_pct` | number | yes |  |
| `effective` | date | yes |  |
| `status` | "Submitted"\|"Approved"\|"Released"\|"Rejected" | - |  |

```json
{
  "id": "ap2",
  "employee_id": "2",
  "cycle": "Annual 2026",
  "rating": 5,
  "kpi": 94,
  "increment_pct": 15,
  "effective": "2027-01-01",
  "status": "Approved"
}
```

### BonusRecord

Relationships: belongs to an employee

| Field | Type | Required on create | Description |
|---|---|---|---|
| `id` | string | - |  |
| `employee_id` | string | - |  |
| `type` | string | yes |  |
| `reason` | string | yes |  |
| `pay_month` | string | yes | (Dec 2026) |
| `amount` | number | yes |  |
| `status` | "Submitted"\|"Approved"\|"Released"\|"Rejected" | - |  |

```json
{
  "id": "b1",
  "employee_id": "1",
  "type": "Joining Bonus",
  "reason": "Welcome bonus",
  "pay_month": "Dec 2026",
  "amount": 5000,
  "status": "Approved"
}
```

### EmployeeTask

| Field | Type | Required on create | Description |
|---|---|---|---|
| `id` | string | - |  |
| `title` | string | - |  |
| `branch` | string | - |  |
| `due` | date | - |  |
| `status` | "Completed"\|"In | - | progress"\|"Overdue" |
| `progress` | number | - | (0-100) |
| `metric` | string | - |  |

```json
{
  "id": "t2",
  "title": "Clinic safety induction",
  "branch": "Renew Madurai",
  "due": "2026-12-10",
  "status": "In progress",
  "progress": 60,
  "metric": "3 / 5 modules"
}
```

### Franchise

Relationships: has many branches / employees

| Field | Type | Required on create | Description |
|---|---|---|---|
| `id` | string | - |  |
| `code` | string | - |  |
| `name` | string | - |  |
| `owner_company` | string | - |  |
| `owner_name` | string | - |  |
| `city` | string | - |  |
| `state` | string | - |  |
| `status` | "Active"\|"Pending"\|"Inactive" | - |  |
| `total_sales` | number | - |  |
| `renew_share` | number | - |  |
| `franchise_share_pct` | number | - |  |
| `company_share_pct` | number | - |  |
| `effective_from` | date | - |  |
| `agreement_start` | date | - |  |
| `agreement_end` | date | - |  |
| `phone` | string | - |  |
| `email` | string | - |  |
| `gst` | string | - |  |
| `employees` | number | - |  |

```json
{
  "id": "4",
  "code": "FR04",
  "name": "Tiruppur",
  "owner_company": "renew plus",
  "owner_name": "pooja",
  "city": "Tiruppur",
  "state": "Tamil Nadu",
  "status": "Active",
  "total_sales": 0,
  "renew_share": 0,
  "franchise_share_pct": 70,
  "company_share_pct": 30,
  "effective_from": "2026-11-19",
  "agreement_start": "2026-11-19",
  "agreement_end": "2029-11-18",
  "phone": "9876500011",
  "email": "tiruppur@renew.com",
  "gst": "33ABCDE1234F1Z5",
  "employees": 0
}
```

### Branch

Relationships: has many employees, customers, leads; may belong to a franchise

| Field | Type | Required on create | Description |
|---|---|---|---|
| `id` | string | - |  |
| `code` | string | - |  |
| `name` | string | - |  |
| `head` | string | - |  |
| `city` | string | - |  |
| `state` | string | - |  |
| `phone` | string | - |  |
| `email` | string | - |  |
| `address` | string | - |  |
| `opened` | date | - |  |
| `status` | "Active"\|"Inactive" | - |  |
| `customers` | number | - |  |
| `employees` | number | - |  |
| `monthly_sales` | number | - | (admin only) |

```json
{
  "id": "9",
  "code": "BR09",
  "name": "R.S puram",
  "head": "Renew plus",
  "city": "R.S Puram",
  "state": "Tamil Nadu",
  "phone": "805690111",
  "email": "rspuram@renew.com",
  "address": "D.No. 36/21A, 4th Floor, Ashirwad Complex, Diwan Bahadur Rd, R.S. Puram, Coimbatore 641002",
  "opened": "2026-11-19",
  "status": "Active",
  "customers": 0,
  "employees": 2,
  "monthly_sales": 0
}
```

### CallRecord

Relationships: belongs to a branch and a telecaller; may link to a lead or customer by phone

| Field | Type | Required on create | Description |
|---|---|---|---|
| `id` | string | - | (OUT-yyyymmddhhmmss-XXXXX) |
| `phone` | string | - |  |
| `customer` | string | - |  |
| `direction` | "Inbound"\|"Outbound" | - |  |
| `branch` | string | - |  |
| `telecaller` | string | - |  |
| `status` | "Completed"\|"Missed" | - |  |
| `outcome` | string | - | (follow up / converted / not interested) |
| `duration` | string | - | (mm:ss) |
| `recording` | boolean | - |  |
| `date` | datetime | - |  |

```json
{
  "id": "OUT-20261124130832-NJAY2",
  "phone": "9854564558",
  "customer": "Mohan",
  "direction": "Outbound",
  "branch": "Renew Madurai",
  "telecaller": "Sathya",
  "status": "Completed",
  "outcome": "follow up",
  "duration": "00:17",
  "recording": true,
  "date": "2026-11-24T13:08:32+05:30"
}
```

### CallSummary

| Field | Type | Required on create | Description |
|---|---|---|---|
| `total` | number | - |  |
| `inbound` | number | - |  |
| `outbound` | number | - |  |
| `answered` | number | - |  |
| `answer_rate` | number | - | (%) |
| `missed` | number | - |  |
| `appointments` | number | - |  |
| `converted` | number | - |  |
| `follow_ups` | number | - |  |
| `avg_talk` | string | - | (mm:ss) |

```json
{
  "total": 34,
  "inbound": 0,
  "outbound": 34,
  "answered": 34,
  "answer_rate": 100,
  "missed": 1,
  "appointments": 0,
  "converted": 1,
  "follow_ups": 26,
  "avg_talk": "00:52"
}
```

### Approval

Relationships: wraps a leave, bill or product request

| Field | Type | Required on create | Description |
|---|---|---|---|
| `id` | string | - |  |
| `type` | "leave"\|"bill"\|"product" | - |  |
| `title` | string | - |  |
| `subtitle` | string | - |  |
| `requested_by` | string | - |  |
| `employee` | {empId, | - | branch, joined} |
| `time` | string | - | (relative text) |
| `highlight` | string | - | (amount / days / qty) |
| `details` | [{label,value}] | - |  |
| `status` | "pending"\|"approved"\|"rejected" | - |  |

```json
{
  "id": "lv-8",
  "type": "leave",
  "title": "Casual Leave - 2 days",
  "subtitle": "Varnalakshmi - HR",
  "requested_by": "Varnalakshmi",
  "employee": {
    "emp_id": "RNG-EMP-1007",
    "branch": "Renew Madurai",
    "joined": "2026-11-20"
  },
  "time": "2h ago",
  "highlight": "2 days",
  "details": [
    {
      "label": "From",
      "value": "12 Dec 2026"
    },
    {
      "label": "To",
      "value": "13 Dec 2026"
    },
    {
      "label": "Reason",
      "value": "Family function"
    }
  ],
  "status": "pending"
}
```

### Notification

Relationships: belongs to a user; may point to an approval type

| Field | Type | Required on create | Description |
|---|---|---|---|
| `id` | string | - |  |
| `title` | string | - |  |
| `body` | string | - |  |
| `time` | string | - |  |
| `read` | boolean | - |  |
| `approval_type` | "leave"\|"bill"\|"product" | - | (opens Approvals tab) |

```json
{
  "id": "nt-5",
  "title": "New leave request",
  "body": "Varnalakshmi applied for 2 days leave",
  "time": "2h ago",
  "read": false,
  "approval_type": "leave"
}
```

### AttendanceEvent

| Field | Type | Required on create | Description |
|---|---|---|---|
| `id` | string | - |  |
| `type` | "login"\|"check_in"\|"logout"\|"auto_logout" | - |  |
| `at` | datetime | - |  |
| `latitude` | number | - |  |
| `longitude` | number | - |  |
| `accuracy` | number | - | (meters) |
| `mocked` | boolean | - | (fake GPS) |
| `place` | {name, | - | address} |

```json
{
  "id": "ev-1",
  "type": "check_in",
  "at": "2026-12-07T09:41:10+05:30",
  "latitude": 9.9252,
  "longitude": 78.1198,
  "accuracy": 12.5,
  "mocked": false,
  "place": {
    "name": "Renew Madurai",
    "address": "KK Nagar, Madurai"
  }
}
```

### Profile

| Field | Type | Required on create | Description |
|---|---|---|---|
| `id` | number | - |  |
| `emp_code` | string | - |  |
| `name` | string | - |  |
| `gender` | string | - |  |
| `dob` | date | - |  |
| `phone` | string | - |  |
| `secondary_phone` | string | - |  |
| `email` | string | - |  |
| `address` | string | - |  |
| `blood_group` | string | - |  |
| `emergency_contact` | string | - |  |
| `profile_photo` | url | - |  |
| `designation` | string | - |  |
| `department` | string | - |  |
| `branch` | {id,name} | - |  |
| `reporting_to` | string | - |  |
| `join_date` | date | - |  |
| `employment_type` | string | - |  |
| `is_wfh` | 0\|1 | - |  |
| `status` | string | - |  |
| `role_name` | string | - |  |
| `pan` | string | - |  |
| `aadhaar_last4` | string | - |  |
| `uan` | string | - |  |
| `bank_name` | string | - |  |
| `account_no_masked` | string | - |  |
| `ifsc` | string | - |  |
| `salary` | {basic,hra,conveyance,special,pfPercent,esiApplicable,professionalTax} | - |  |
| `monthly_gross` | number | - |  |
| `monthly_net` | number | - |  |
| `annual_ctc` | number | - |  |

```json
{
  "id": 1,
  "emp_code": "RNG-EMP-1010",
  "name": "Thirumurugan",
  "gender": "Male",
  "dob": "1994-08-21",
  "phone": "8545454545",
  "secondary_phone": null,
  "email": "thiru@renew.com",
  "address": "Madurai",
  "blood_group": "O+",
  "emergency_contact": "9000033333",
  "profile_photo": null,
  "designation": "HR",
  "department": "Operations",
  "branch": {
    "id": 1,
    "name": "Renew Madurai"
  },
  "reporting_to": null,
  "join_date": "2026-11-26",
  "employment_type": "Full time",
  "is_wfh": 0,
  "status": "Active",
  "role_name": "HR",
  "pan": "ABCDE****F",
  "aadhaar_last4": "4321",
  "uan": "1012345678",
  "bank_name": "HDFC Bank",
  "account_no_masked": "XXXXXX7890",
  "ifsc": "HDFC0001234",
  "salary": {
    "basic": 10000,
    "hra": 4000,
    "conveyance": 1600,
    "special": 4400,
    "pf_percent": 12,
    "esi_applicable": false,
    "professional_tax": 0
  },
  "monthly_gross": 20000,
  "monthly_net": 18200,
  "annual_ctc": 262200
}
```

### Dashboard

| Field | Type | Required on create | Description |
|---|---|---|---|
| `role` | "admin"\|"manager"\|"hr"\|"telecaller"\|"staff" | - | Role group the server used |
| `stats` | DashboardStats | - | Numbers for the widgets of this role (see example) |
| `pending_approvals` | number | - | Pending approvals badge |
| `unread_notifications` | number | - | Bell badge |

```json
{
  "role": "manager",
  "stats": {
    "staff_total": 4,
    "staff_present": 3,
    "staff_on_leave": 1,
    "staff_late": 1,
    "walk_ins_today": 12,
    "walk_ins_new": 7,
    "walk_ins_returning": 5,
    "walk_ins_yesterday": 9,
    "bills_generated": 18,
    "bills_pending": 6,
    "bills_cancelled": 1,
    "payment_collected": 38400,
    "payment_cash": 12400,
    "payment_card": 9000,
    "payment_upi": 17000,
    "payment_due": 9600,
    "bills_amount": 48000,
    "leads_new": 14,
    "leads_converted_percent": 21,
    "appointments_total": 22,
    "appointments_today": 9,
    "stock_value": 182000,
    "lead_sources": [
      {
        "name": "Instagram",
        "count": 46
      },
      {
        "name": "Facebook",
        "count": 31
      }
    ],
    "revenue": {
      "series": [
        {
          "label": "Jul",
          "income": 310000,
          "expense": 220000
        },
        {
          "label": "Aug",
          "income": 345000,
          "expense": 236000
        }
      ]
    }
  },
  "pending_approvals": 3,
  "unread_notifications": 2
}
```

Constraints: phone / mobile 10 digits · pincode 6 digits · employee code `RNG-EMP-####` · request numbers `LV-YYYY-####`, `MR-YYYY-####` · status fields are closed lists (the server rejects other values with 422) · appointments are cancelled, not removed (status `cancelled`).

---

## G. Build order, status and verification

### G1. Build order for the backend
1. `auth/login`, `auth/bootstrap`, `auth/refresh`, role prefix check, permissions + menu per role
2. `dashboard`, `profile`, `notifications`
3. `branches`, `franchises`, `hr/employees` (+ its sub-lists)
4. `leads`, `follow-ups`, `calls`
5. `appointments`, `customers` (+ treatments)
6. `approvals`, `hr/leave-requests`, `hr/manpower-requests`, `hr/vacancies`, `hr/candidates`
7. `hr/payroll`, `hr/appraisals`, `hr/bonuses`, `hr/attendance`, `attendance/*`

### G2. App side
| Item | Where | Status |
|---|---|---|
| Role-id URL prefix, envelope, list shape (stats / filters / tabs / capabilities), snake ↔ camel keys | `src/core/api/{resourceApi,caseMap}.ts` | Completed |
| Endpoint paths | `src/core/api/config.ts` | Completed |
| Server-driven permissions, menu, dashboard widgets, quick actions (A9) | `src/core/access/accessStore.ts`, `features/modules/model/useMenuModules.ts`, `features/dashboard/registry/serverWidgets.ts` | Completed (unit tested, not tried against a real server) |
| Services with `USE_MOCK = true` | `src/features/*/service` | Completed (mock data kept) |
| Screens switched to the services | each screen | Pending, per module when its API is live |
| Backend, migrations, permission middleware | outside this repo | Blocked |

### G3. Services
| Module | Service | Endpoints | Backend |
|---|---|---|---|
| Auth | `src/features/login/service/authService.ts` | 4 | Existing |
| Profile | `src/features/profile/service/profileService.ts` | 2 | Existing |
| Dashboard | `src/features/dashboard/service/dashboardService.ts` | 1 | Blocked (to build / confirm) |
| Notifications | `src/features/notifications/service/notificationsService.ts` | 3 | Blocked (to build / confirm) |
| Approvals | `src/features/approvals/service/approvalsService.ts` | 3 | Blocked (to build / confirm) |
| Attendance | `src/features/attendance/service/attendanceService.ts` | 4 | Blocked (to build / confirm) |
| Leads | `src/features/leads/service/leadsService.ts` | 8 | Blocked (to build / confirm) |
| Follow-ups | `src/features/followUps/service/followUpsService.ts` | 4 | Blocked (to build / confirm) |
| Call Center | `src/features/callcenter/service/callCenterService.ts` | 3 | Blocked (to build / confirm) |
| Appointments | `src/features/appointments/service/appointmentsService.ts` | 6 | Blocked (to build / confirm) |
| Customers | `src/features/customers/service/customersService.ts` | 3 | Blocked (to build / confirm) |
| HR - Employees | `src/features/hr/service/hrService.ts` | 8 | Blocked (to build / confirm) |
| HR - Attendance | `src/features/hr/service/hrService.ts` | 1 | Blocked (to build / confirm) |
| HR - Leave | `src/features/hr/service/hrService.ts` | 3 | Blocked (to build / confirm) |
| HR - Recruitment | `src/features/hr/service/hrService.ts` | 8 | Blocked (to build / confirm) |
| HR - Payroll | `src/features/hr/service/hrService.ts` | 2 | Blocked (to build / confirm) |
| HR - Appraisals | `src/features/hr/service/hrService.ts` | 9 | Blocked (to build / confirm) |
| Franchise | `src/features/franchise/service/franchiseService.ts` | 3 | Blocked (to build / confirm) |
| Branch | `src/features/branch/service/branchService.ts` | 3 | Blocked (to build / confirm) |

### G4. Verification
| Check | Result |
|---|---|
| `npm run docs:api` self-check (every endpoint has a valid success example and roles, every screen points to a real endpoint) | passed at generation |
| Calls against the real server | **Not run.** No backend implements these endpoints yet. Role, 401, 403 and cross-record tests are backend work (section A8). |

