# Renew+ Employee App: Role-based API Document

Complete API structure for every screen designed in the app, grouped by role and category.
This extends `docs/API_SPEC.md` (which documents the endpoints already live) with the role id in the URL
and the new modules (Leads, Follow-ups, Appointments).

> **Status:** PROPOSED contract for the backend. Items marked **LIVE** exist today
> (see `src/core/api/config.ts`); everything else is new and needs backend work.

---

## 1. How the URL works

The role id is part of the path. The app knows the role id after login and puts it in every URL.

```
{BASE_URL}/{role_id}/{category}/{resource}

BASE_URL = https://crm.renewhairandskincare.com/api/employee
```

| Part | Meaning | Example |
|---|---|---|
| `role_id` | Numeric id of the logged-in role | `2` (Branch Manager) |
| `category` | A group of related screens | `leads`, `appointments`, `dashboard` |
| `resource` | The item or action | `12`, `12/status`, `slots` |

Examples

```
POST /api/employee/2/login               Branch Manager login
POST /api/employee/3/login               Telecaller login
GET  /api/employee/2/dashboard           Branch Manager dashboard numbers
GET  /api/employee/3/dashboard           Telecaller dashboard numbers
GET  /api/employee/1/leads               Admin: leads of ALL branches
GET  /api/employee/3/leads               Telecaller: only own leads
```

Rules the backend must follow

1. **Login is the only call made before the role is known.** The app first asks the user to pick or enter a role,
   or the login screen is opened per role (`/{role_id}/login`). See section 3 for the alternative.
2. **The token decides the truth, the URL is a routing key.** If the `role_id` in the URL does not match the
   role of the token, answer `403`. Never trust the URL alone.
3. **The same category can return different data per role.** `GET /{role_id}/leads` is "all leads" for Admin,
   "branch leads" for Branch Manager, and "my leads" for Telecaller. The app code stays the same.
4. A role that does not own a category answers `404` (the endpoint does not exist for it), not an empty list.

---

## 2. Roles

| role_id | Role | Server `role_name` | App role key | Dashboard design |
|---|---|---|---|---|
| 1 | Admin | `Admin` | `admin` | Branch Manager design, company-wide numbers |
| 2 | Branch Manager | `Branch Manager` | `branchmanager` | Branch details, revenue, lead sources, walk-ins, call center, stock |
| 3 | Telecaller | `Telecaller` | `telecaller` | Call status, My day, My work, Added tasks |
| 4 | HR | `HR` | `hr` | My work only |

The ids above are proposals. Replace them with the real ids of the `roles` table.
`role_name` must normalize (lowercase, letters and digits only) to the app role key.

### Access matrix (which category each role can call)

| Category | Admin (1) | Branch Manager (2) | Telecaller (3) | HR (4) |
|---|:--:|:--:|:--:|:--:|
| Auth (login, logout) | yes | yes | yes | yes |
| Profile | yes | yes | yes | yes |
| Attendance | yes | yes | yes | yes |
| Notifications | yes | yes | yes | yes |
| Dashboard | yes | yes | yes | yes (My work) |
| Approvals | yes | yes | no | no |
| Leads | yes | yes | yes | no |
| Follow-ups | yes | yes | yes | no |
| Appointments | yes | yes | yes | no |
| Call center | yes | yes | yes | no |
| Stock | yes | yes | no | no |
| Branch | yes | yes | no | no |

This matches `ROLE_PERMISSIONS` in `src/core/permissions/rolePermissions.ts`.

---

## 3. Common rules

| Item | Value |
|---|---|
| Auth header | `Authorization: Bearer <token>` on every call except login |
| Content type | `application/json` |
| Field names | `snake_case` |
| Dates | `YYYY-MM-DD`. Date and time: ISO 8601 UTC (`2026-11-28T04:58:37Z`) |
| Appointment time | Local `HH:mm` (24 hour) with `date` as `YYYY-MM-DD` |
| Money | Number in rupees (`18000`), no symbol |
| Pagination | `?page=1&per_page=20` |
| Search | `?search=` (name, phone, id) |

**Success envelope**

```json
{ "success": true, "message": "OK", "data": { } }
```

**Paged list**

```json
{
  "success": true,
  "message": "OK",
  "data": {
    "items": [ ],
    "pagination": { "page": 1, "per_page": 20, "total": 58, "last_page": 3 }
  }
}
```

**Errors**

| HTTP | When | Body |
|---|---|---|
| 401 | Token missing or expired (app goes to Login) | `{ "success": false, "message": "Unauthenticated." }` |
| 403 | Token role does not match `role_id` in the URL, or no permission | `{ "success": false, "message": "Not allowed." }` |
| 404 | Record not found, or category does not exist for this role | `{ "success": false, "message": "Not found." }` |
| 409 | Slot taken, request already decided | `{ "success": false, "message": "This slot is already booked." }` |
| 422 | Validation failed | `{ "success": false, "message": "Validation failed", "errors": { "phone": ["Enter a valid 10-digit mobile number"] } }` |

### Alternative: login without a role in the URL

If the app should not ask for a role before login, keep one public endpoint and return the role id,
then use `/{role_id}/...` for everything after:

```
POST /api/employee/login          returns data.role_id, data.role_name, data.token
```

Both work. Pick one and keep it for all roles.

---

## 4. Endpoint summary by category

`{r}` = `role_id`. Method, path, and which roles own it.

### 4.1 Auth

| Method | Path | Roles | Purpose |
|---|---|---|---|
| POST | `/{r}/login` | all | Login, returns token and user |
| POST | `/{r}/logout` | all | Logout |

### 4.2 Profile

| Method | Path | Roles | Purpose |
|---|---|---|---|
| GET | `/{r}/profile` | all | Full profile |
| PUT | `/{r}/profile` | all | Update editable fields |

### 4.3 Dashboard

| Method | Path | Roles | Purpose |
|---|---|---|---|
| GET | `/{r}/dashboard` | all | Numbers for the role's dashboard (different body per role) |
| GET | `/{r}/dashboard/sections/{key}` | 1, 2 | Full list behind one card (`attendance`, `walkIn`, `bill`, `treatment`, `product`, `payment`) |

### 4.4 Attendance

| Method | Path | Roles | Purpose |
|---|---|---|---|
| GET | `/{r}/attendance/today` | all | Today's status |
| POST | `/{r}/attendance/check-in` | all | Mark attendance |
| POST | `/{r}/attendance/check-out` | all | Logout or auto logout |
| GET | `/{r}/attendance/history` | all | Paged history |

### 4.5 Notifications

| Method | Path | Roles | Purpose |
|---|---|---|---|
| GET | `/{r}/notifications` | all | List and unread count |
| POST | `/{r}/notifications/{id}/read` | all | Mark one read |
| POST | `/{r}/notifications/read-all` | all | Mark all read |

### 4.6 Approvals (Admin, Branch Manager)

| Method | Path | Roles | Purpose |
|---|---|---|---|
| GET | `/{r}/approvals` | 1, 2 | List (`type`, `status` filters) |
| POST | `/{r}/approvals/{id}/approve` | 1, 2 | Approve |
| POST | `/{r}/approvals/{id}/reject` | 1, 2 | Reject |

### 4.7 Leads (Admin, Branch Manager, Telecaller)

| Method | Path | Roles | Purpose |
|---|---|---|---|
| GET | `/{r}/leads` | 1, 2, 3 | List with stats |
| POST | `/{r}/leads` | 1, 2, 3 | Add lead |
| GET | `/{r}/leads/{id}` | 1, 2, 3 | One lead |
| PUT | `/{r}/leads/{id}` | 1, 2, 3 | Update lead |
| POST | `/{r}/leads/{id}/assign` | 1, 2 | Assign a telecaller |
| GET | `/{r}/leads/options` | 1, 2, 3 | Lists for the Add Lead form (sources, services, branches, telecallers) |

### 4.8 Follow-ups (Admin, Branch Manager, Telecaller)

| Method | Path | Roles | Purpose |
|---|---|---|---|
| GET | `/{r}/follow-ups` | 1, 2, 3 | List with stats |
| POST | `/{r}/follow-ups` | 1, 2, 3 | Schedule a follow-up |
| POST | `/{r}/follow-ups/{id}/complete` | 1, 2, 3 | Mark done |

### 4.9 Appointments (Admin, Branch Manager, Telecaller)

| Method | Path | Roles | Purpose |
|---|---|---|---|
| GET | `/{r}/appointments` | 1, 2, 3 | List with stats (calendar and list views) |
| POST | `/{r}/appointments` | 1, 2, 3 | Book an appointment |
| GET | `/{r}/appointments/{id}` | 1, 2, 3 | One appointment |
| POST | `/{r}/appointments/{id}/status` | 1, 2, 3 | Change status |
| GET | `/{r}/appointments/slots` | 1, 2, 3 | Free slots for a day |
| GET | `/{r}/appointments/lookup` | 1, 2, 3 | Returning visitor by mobile number |

### 4.10 Call center, Stock, Branch (screens still to design)

| Method | Path | Roles | Purpose |
|---|---|---|---|
| GET | `/{r}/call-center` | 1, 2, 3 | Calls summary and team status |
| GET | `/{r}/stock` | 1, 2 | Stock value, low stock, expiring |
| GET | `/{r}/branch` | 1, 2 | Branch details |

---

## 5. Auth

### 5.1 Login

`POST /api/employee/login` (no token)

Request

```json
{
  "emp_code": "RNG-EMP-1010",
  "password": "secret123",
  "device_name": "Samsung SM-A546E",
  "latitude": 9.9252,
  "longitude": 78.1198
}
```

Response 200

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "1|a8f3...e91",
    "role_id": 2,
    "role_name": "Branch Manager",
    "user": {
      "id": 14,
      "emp_code": "RNG-EMP-1010",
      "name": "Thirumurugan",
      "role_name": "Branch Manager",
      "branch": { "id": 3, "name": "Renew Madurai" }
    }
  }
}
```

Response 401 `{ "success": false, "message": "Incorrect username or password." }`
Response 403 (employee exists but belongs to another role): `{ "success": false, "message": "This account is not a Telecaller." }`

### 5.2 Logout

`POST /api/employee/{role_id}/logout` . Body: none.

```json
{ "success": true, "message": "Logged out" }
```

---

## 6. Dashboard (one endpoint, one body per role)

`GET /api/employee/{role_id}/dashboard`

### 6.1 Admin (role 1) and Branch Manager (role 2)

Same body and same design. Admin gets company-wide totals, Branch Manager gets own branch.

```json
{
  "success": true,
  "message": "OK",
  "data": {
    "date": "2026-11-28",
    "scope": { "type": "branch", "id": 3, "name": "Renew Madurai" },
    "staff":      { "total": 18, "present": 15, "on_leave": 2, "late": 1 },
    "walk_ins":   { "today": 42, "new": 17, "returning": 25, "yesterday": 37, "converted": 6,
                    "payment": { "amount": 48200, "paid_count": 11 } },
    "bills":      { "generated": 36, "pending": 4, "cancelled": 1, "amount": 9599 },
    "treatments": { "done": 28, "in_progress": 5, "scheduled": 12 },
    "products":   { "sold": 64, "low_stock": 6, "out_of_stock": 2 },
    "payments":   { "collected": 184500, "cash": 42000, "card": 61500, "upi": 81000, "due": 12800 },
    "leads":      { "new": 58, "converted_percent": 3.4 },
    "appointments": { "total": 2, "today": 0 },
    "stock":      { "value": 360 },
    "lead_sources": [
      { "name": "Instagram", "count": 36 },
      { "name": "Facebook", "count": 12 },
      { "name": "Unknown", "count": 10 }
    ],
    "revenue": {
      "series": [
        { "label": "Oct 26", "income": 0, "expense": 0 },
        { "label": "Nov 26", "income": 4994, "expense": 360 }
      ],
      "total_income":  { "amount": 4994, "count": 8 },
      "total_expense": { "amount": 360, "count": 2 },
      "profit_margin": { "percent": 92.8, "count": 8 },
      "to_collect":    { "amount": 4605, "count": 3 }
    },
    "call_center": {
      "calls": { "total": 33, "answered": 32, "missed": 1, "avg_talk_seconds": 53 },
      "team":  { "available": 4, "offline": 6, "away": 1 }
    },
    "stock_alerts": {
      "value": 360, "units": 3, "products": 1, "low_threshold": 10, "expiry_window_days": 30,
      "low_stock": [
        { "id": "l1", "name": "Syringe", "location": "Central Store", "quantity": 0, "min": 10 }
      ],
      "expiring": [
        { "id": "e1", "name": "Syringe", "location": "Bengaluru", "batch": "B-2026-0001-01",
          "units": 3, "expiry_date": "2026-11-26" }
      ]
    },
    "pending_approvals": 5,
    "unread_notifications": 3
  }
}
```

Every block after `bills` is optional. The app hides a card or section when its block is missing.
Admin also gets `scope: { "type": "company" }`.

### 6.2 Telecaller (role 3)

```json
{
  "success": true,
  "message": "OK",
  "data": {
    "date": "2026-11-28",
    "call_status": "online",
    "day":  { "calls_made": 18, "connected": 11, "follow_ups_due": 4, "appointments_booked": 2,
              "leads_assigned": 9, "converted": 1 },
    "work": { "total_leads": 58, "pending_follow_ups": 12, "overdue": 3,
              "not_contacted": 40, "conversion_percent": 3 },
    "tasks": [
      { "id": 1, "title": "Call Mohan about hair treatment", "date": "2026-11-28T16:00:00Z" },
      { "id": 2, "title": "Confirm Kaveri's appointment", "date": "2026-11-29T10:00:00Z" }
    ]
  }
}
```

`call_status`: `online` | `offline`. The status is changed with `PUT /{r}/call-status` (body `{ "status": "online" }`).

### 6.3 HR (role 4)

Only the "My work" block.

```json
{
  "success": true,
  "message": "OK",
  "data": {
    "date": "2026-11-28",
    "work": { "total_leads": 0, "pending_follow_ups": 0, "overdue": 0, "not_contacted": 0, "conversion_percent": 0 }
  }
}
```

Replace the content of `work` with HR numbers (for example `open_leaves`, `onboarding`, `attendance_exceptions`)
when the HR dashboard is designed. Send the new keys and the app tiles are updated to match.

### 6.4 Card details (Admin, Branch Manager)

`GET /api/employee/{role_id}/dashboard/sections/{key}`
`key` = `attendance` | `walkIn` | `bill` | `treatment` | `product` | `payment`

```json
{
  "success": true,
  "message": "OK",
  "data": {
    "key": "bill",
    "records": [
      { "id": "b1", "title": "INV-2041 · Anitha M", "subtitle": "PRP therapy · 10:50 AM",
        "value": "₹8,500", "status": { "label": "Paid", "tone": "green" } }
    ]
  }
}
```

`tone` = `green` | `orange` | `red` | `blue` | `gray`.

---

## 7. Profile, Attendance, Notifications, Approvals

These are identical for every role that owns them, with the role id added to the path.
Request and response bodies are unchanged from `docs/API_SPEC.md`:

| This document | Body documented in API_SPEC.md |
|---|---|
| `GET /{r}/profile`, `PUT /{r}/profile` | sections 3 and 4 |
| `GET /{r}/attendance/today`, `POST .../check-in`, `POST .../check-out`, `GET .../history` | sections 13 to 16 |
| `GET /{r}/notifications`, `POST .../{id}/read`, `POST .../read-all` | sections 7 to 9 |
| `GET /{r}/approvals`, `POST .../{id}/approve`, `POST .../{id}/reject` | sections 10 to 12 |

For Admin and Branch Manager the data is scoped (Admin: company, Branch Manager: own branch).
Roles 3 and 4 answer `404` on `/approvals`.

---

## 8. Leads

### 8.1 List

`GET /api/employee/{role_id}/leads?status=&search=&source=&branch_id=&telecaller_id=&page=1&per_page=20`

| Query | Values |
|---|---|
| `status` | `new`, `contacted`, `follow_up`, `converted`, `lost` |
| `search` | name, phone or lead id |
| `source`, `branch_id`, `telecaller_id` | optional filters (Admin and Branch Manager) |

Scope: Admin = all branches, Branch Manager = own branch, Telecaller = assigned to the user.

```json
{
  "success": true,
  "message": "OK",
  "data": {
    "stats": {
      "total": 58,
      "follow_ups_today": 0,
      "overdue": 12,
      "not_contacted": 40,
      "conversion_rate": 3
    },
    "items": [
      {
        "id": "LD-00058",
        "name": "Anitha Rajan",
        "phone": "9840012345",
        "pincode": "625001",
        "gender": "female",
        "source": "Instagram",
        "service_category": "Hair",
        "status": "new",
        "belongs_to": "branch",
        "branch": { "id": 3, "name": "Renew Madurai" },
        "telecaller": { "id": 21, "name": "Priya" },
        "address": "12 Gandhi Road, Madurai",
        "reason": "Hair fall treatment",
        "contacted": false,
        "next_follow_up": null,
        "created_at": "2026-11-28T03:30:00Z"
      }
    ],
    "pagination": { "page": 1, "per_page": 20, "total": 58, "last_page": 3 }
  }
}
```

The mobile list has no Bulk actions, Share enquiry link or Export, so the API does not need them.

### 8.2 Add lead

`POST /api/employee/{role_id}/leads`

```json
{
  "name": "Anitha Rajan",
  "phone": "9840012345",
  "pincode": "625001",
  "gender": "female",
  "source": "Instagram",
  "service_category": "Hair",
  "status": "new",
  "belongs_to": "branch",
  "branch_id": 3,
  "telecaller_id": null,
  "address": "12 Gandhi Road, Madurai",
  "reason": "Hair fall treatment"
}
```

| Field | Rule |
|---|---|
| `phone` | required, 10 digits |
| `gender` | required: `male`, `female`, `other` |
| `status` | required: `new`, `contacted`, `follow_up`, `converted`, `lost` |
| `pincode` | optional, 6 digits |
| `belongs_to` | `branch` or `franchise` |
| `telecaller_id` | optional, `null` = unassigned |
| `address` | optional, max 200 characters |
| `name`, `source`, `service_category`, `reason` | optional |

Response 201

```json
{ "success": true, "message": "Lead added", "data": { "id": "LD-00059", "status": "new" } }
```

Response 422 (duplicate phone)

```json
{ "success": false, "message": "Validation failed", "errors": { "phone": ["This number is already a lead (LD-00041)."] } }
```

### 8.3 Form options

`GET /api/employee/{role_id}/leads/options`

```json
{
  "success": true,
  "message": "OK",
  "data": {
    "sources": ["Instagram", "Facebook", "Google", "Walk-in", "Referral", "Other"],
    "service_categories": ["Hair", "Skin", "Laser", "Weight loss", "Other"],
    "statuses": [ { "key": "new", "label": "New lead" }, { "key": "follow_up", "label": "Follow-up" } ],
    "branches": [ { "id": 3, "name": "Renew Madurai" } ],
    "telecallers": [ { "id": 21, "name": "Priya" } ]
  }
}
```

`branches` and `telecallers` follow the role: Telecaller gets only own branch and self.
The mobile form reads these lists instead of fixed text.

### 8.4 Update, assign

`PUT /{r}/leads/{id}` takes the same body as Add (all fields optional).
`POST /{r}/leads/{id}/assign` body `{ "telecaller_id": 21 }` (Admin, Branch Manager).

---

## 9. Follow-ups

### 9.1 List

`GET /api/employee/{role_id}/follow-ups?state=&search=&page=1&per_page=20`

`state`: `today`, `overdue`, `upcoming`, `completed`, `appointment`.

```json
{
  "success": true,
  "message": "OK",
  "data": {
    "stats": {
      "total_leads": 56,
      "total_follow_ups": 12,
      "due_today": 0,
      "completed": 0,
      "appointments": 0
    },
    "items": [
      {
        "id": 301,
        "lead_id": "LD-00058",
        "name": "Mohan",
        "phone": "9854564558",
        "source": "Facebook",
        "service_category": "Hair",
        "telecaller": { "id": 21, "name": "Sakthi" },
        "type": "call",
        "state": "pending",
        "count": 2,
        "date": "2026-11-28T10:30:00Z"
      }
    ],
    "pagination": { "page": 1, "per_page": 20, "total": 12, "last_page": 1 }
  }
}
```

`type`: `call` | `visit` | `whatsapp`. `state`: `pending` | `completed` | `appointment`.

### 9.2 Schedule

`POST /{r}/follow-ups`

```json
{ "lead_id": "LD-00058", "type": "call", "date": "2026-11-29T10:30:00Z", "note": "Ask about price" }
```

### 9.3 Mark done

`POST /{r}/follow-ups/{id}/complete`

```json
{ "outcome": "interested", "note": "Wants to visit on Sunday", "next_date": "2026-12-01T10:00:00Z" }
```

`outcome`: `interested` | `not_interested` | `no_answer` | `appointment_booked`. `next_date` is optional.

```json
{ "success": true, "message": "Follow-up completed", "data": { "id": 301, "state": "completed", "count": 3 } }
```

---

## 10. Appointments

### 10.1 List

`GET /api/employee/{role_id}/appointments?from=2026-11-22&to=2026-11-28&status=&search=&page=1&per_page=50`

Calendar view: send `from` and `to` of the week. List view: leave them out and page.
`status`: `scheduled`, `in_progress`, `converted`, `cancelled`.

```json
{
  "success": true,
  "message": "OK",
  "data": {
    "stats": { "today": 0, "scheduled": 0, "in_progress": 0, "converted": 2, "converted_percent": 100 },
    "items": [
      {
        "id": "AP-1006",
        "name": "Anitha Rajan",
        "phone": "9840012345",
        "email": null,
        "gender": "female",
        "age": "29",
        "address": "12 Gandhi Road, Madurai",
        "pincode": "625001",
        "source": "Instagram",
        "date": "2026-11-28",
        "time": "10:30",
        "duration_minutes": 45,
        "branch": { "id": 3, "name": "Renew Madurai" },
        "doctor": { "id": 8, "name": "Dr. Anitha" },
        "status": "scheduled",
        "notes": null
      }
    ],
    "pagination": { "page": 1, "per_page": 50, "total": 7, "last_page": 1 }
  }
}
```

### 10.2 Free slots

`GET /api/employee/{role_id}/appointments/slots?date=2026-11-28&branch_id=3`

Every slot is 45 minutes. A slot is `free` when at least one doctor is available.

```json
{
  "success": true,
  "message": "OK",
  "data": {
    "date": "2026-11-28",
    "slot_minutes": 45,
    "periods": [
      { "key": "morning",   "label": "Morning",   "range": "9 AM - 12 PM", "free": 4 },
      { "key": "afternoon", "label": "Afternoon", "range": "12 - 4 PM",    "free": 6 },
      { "key": "evening",   "label": "Evening",   "range": "After 4 PM",   "free": 4 }
    ],
    "slots": [
      { "time": "12:00", "period": "afternoon", "free": true,  "reason": null,
        "doctors": [ { "id": 8, "name": "Dr. Anitha" }, { "id": 9, "name": "Dr. Karthik" } ] },
      { "time": "12:45", "period": "afternoon", "free": false, "reason": "booked", "doctors": [] },
      { "time": "09:00", "period": "morning",   "free": false, "reason": "past",   "doctors": [] }
    ]
  }
}
```

`reason`: `booked` | `past` | `no_doctor` | `null`. Doctors are returned per slot, so the app does not call a second endpoint.

### 10.3 Returning visitor

`GET /api/employee/{role_id}/appointments/lookup?phone=9840012345`

```json
{
  "success": true,
  "message": "OK",
  "data": {
    "found": true,
    "visitor": {
      "name": "Anitha Rajan", "email": null, "gender": "female", "age": "29",
      "address": "12 Gandhi Road, Madurai", "pincode": "625001", "source": "Instagram"
    }
  }
}
```

Not found: `{ "found": false, "visitor": null }`. The app calls this once the 10th digit is typed.

### 10.4 Book

`POST /api/employee/{role_id}/appointments`

```json
{
  "phone": "9840012345",
  "name": "Anitha Rajan",
  "email": null,
  "gender": "female",
  "age": "29",
  "address": "12 Gandhi Road, Madurai",
  "pincode": "625001",
  "source": "Instagram",
  "date": "2026-11-28",
  "time": "12:00",
  "branch_id": 3,
  "doctor_id": 8,
  "notes": "First consultation"
}
```

| Field | Rule |
|---|---|
| `phone` | required, 10 digits |
| `name` | required |
| `date`, `time` | required, must be a free slot |
| `doctor_id` | required, must be free at that slot |
| `branch_id` | defaults to the user's branch |
| other fields | optional |

Response 201

```json
{ "success": true, "message": "Appointment booked", "data": { "id": "AP-1007", "status": "scheduled" } }
```

Response 409

```json
{ "success": false, "message": "This slot is already booked.", "errors": { "time": ["Pick another slot."] } }
```

### 10.5 Change status

`POST /{r}/appointments/{id}/status`

```json
{ "status": "in_progress" }
```

Allowed moves: `scheduled` to `in_progress` or `cancelled`, `in_progress` to `converted` or `cancelled`.
A finished appointment answers `409`.

---

## 11. Call center, Stock, Branch (screens still to be designed)

Their quick actions currently show "coming soon". Reserved endpoints:

```
GET /api/employee/{role_id}/call-center     calls and team (same shape as dashboard.call_center)
GET /api/employee/{role_id}/stock           value, low stock, expiring (same shape as dashboard.stock_alerts)
GET /api/employee/{role_id}/branch          branch details, working hours, staff count
```

---

## 12. What changes in the app

1. **Put `role_id` into the URL.** In `src/core/api/config.ts` the `Endpoints` class has fixed strings
   (`'auth/login'`, `'branch-manager/dashboard'`). Turn them into functions that take the role id,
   for example `Endpoints.leads(roleId)` returns `${roleId}/leads`. Keep the role id in the session
   (it is already stored with the user) so screens never pass it by hand.
2. **One dashboard endpoint.** Replace `branch-manager/dashboard` with `{role_id}/dashboard`.
   The dashboard data sources (`src/features/dashboard/registry/dataSources.ts`) pick the mapper by role:
   Admin and Branch Manager use `mapDashboard`, Telecaller and HR use the telecaller stats mapper.
3. **Replace the mock stores.** Leads, follow-ups, appointments and the Admin dashboard currently use
   in-memory sample data:
   `features/leads/model/leadsStore.ts`, `features/followUps/model/followUps.ts`,
   `features/appointments/model/appointments.ts`, `features/admin/service/adminService.ts`.
   Each one swaps its seed array for the calls above. The screens do not change.
4. **Form options from the server.** The Add Lead and Add Appointment screens use fixed lists for sources,
   services, branches, doctors and telecallers. Load them from `leads/options` and `appointments/slots`.
5. **Error handling already in place.** 401 sends the user to Login. Show the `message` of 403, 409 and 422
   in an alert, and put each `errors.<field>` under its input.

---

## 13. Checklist for the backend

- [ ] Return `role_id` and `role_name` from login.
- [ ] Reject a request when the token role differs from the `role_id` in the path (403).
- [ ] Scope every list by role (Admin: all, Branch Manager: branch, Telecaller: assigned to self).
- [ ] Use the same envelope, `snake_case`, and error shapes as section 3.
- [ ] Enforce unique phone on leads and a unique doctor per slot on appointments (409 or 422).
- [ ] Send `stats` together with each list, so the count cards need no extra call.
- [ ] Keep optional dashboard blocks optional. A missing block hides that card in the app.
