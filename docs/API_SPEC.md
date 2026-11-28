# Renew+ Employee App: API Specification

Base URL: `https://crm.renewhairandskincare.com/api/`
All end points are defined in one class: `src/core/api/config.ts` (`Endpoints`).

## Common rules

| Item | Value |
|---|---|
| Auth header | `Authorization: Bearer <token>` on every call except Login |
| Content type | `application/json` |
| Field names | `snake_case` |
| Dates | `YYYY-MM-DD` · Date + time: ISO 8601 UTC (`2026-11-24T04:58:37Z`) |
| Money | Number in rupees (`18000`), no symbols |

**Every response uses this envelope**

```json
{ "success": true, "message": "OK", "data": { } }
```

**Errors**

| HTTP | When | Body |
|---|---|---|
| 401 | Token missing / expired (app goes to Login) | `{ "success": false, "message": "Unauthenticated." }` |
| 403 | Role not allowed | `{ "success": false, "message": "Not allowed." }` |
| 404 | Record not found | `{ "success": false, "message": "Not found." }` |
| 422 | Validation failed | `{ "success": false, "message": "Validation failed", "errors": { "phone": ["Enter a valid mobile number"] } }` |

---

## Summary

| # | Screen | Method | End point | Purpose |
|---|---|---|---|---|
| 1 | Login | POST | `employee/login` | Login, returns token + user |
| 2 | Settings / Menu | POST | `auth/logout` | Logout |
| 3 | Profile | GET | `employee/profile` | Full profile |
| 4 | Profile | PUT | `employee/profile` | Update editable fields |
| 5 | Dashboard | GET | `branch-manager/dashboard` | Today's numbers (grid cards) |
| 6 | Card details | GET | `branch-manager/sections/{key}` | Full list for one card |
| 7 | Notifications | GET | `notifications` | List |
| 8 | Notifications | POST | `notifications/{id}/read` | Mark one read |
| 9 | Notifications | POST | `notifications/read-all` | Mark all read |
| 10 | Approvals | GET | `approvals` | Leave / bills / product requests |
| 11 | Approvals | POST | `approvals/{id}/approve` | Approve |
| 12 | Approvals | POST | `approvals/{id}/reject` | Reject |
| 13 | Attendance | GET | `attendance/today` | Today's status |
| 14 | Attendance | POST | `attendance/check-in` | Mark attendance |
| 15 | Attendance | POST | `attendance/check-out` | Logout / auto logout |
| 16 | Attendance history | GET | `attendance/history` | Paged history |

---

## 1. Login

`POST employee/login` (no token needed)

Request
```json
{
  "emp_code": "RNG-EMP-1008",
  "password": "secret123",
  "device_name": "Samsung SM-A546E",
  "latitude": 12.9716,
  "longitude": 77.5946,
  "server": "app"
}
```

Response 200
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "1|a8f3...e91",
    "role": "Branch Manager",
    "user": {
      "id": 14,
      "emp_code": "RNG-EMP-1008",
      "name": "Raja sathyavan.S",
      "role_name": "Branch Manager"
    },
    "navConfig": null
  }
}
```

Response 401
```json
{ "success": false, "message": "Incorrect username or password." }
```

## 2. Logout

`POST auth/logout`  ·  Request body: none

```json
{ "success": true, "message": "Logged out" }
```

---

## 3. Get profile

`GET employee/profile`

Response 200
```json
{
  "success": true,
  "message": "OK",
  "data": {
    "user": {
      "id": 14,
      "emp_code": "RNG-EMP-1008",
      "name": "Raja sathyavan.S",
      "gender": "Other",
      "dob": null,
      "phone": "8526707525",
      "secondary_phone": null,
      "email": "rajasathyavan1996@gmail.com",
      "address": "Madurai, Tamil Nadu, IND",
      "blood_group": null,
      "emergency_contact": null,
      "profile_photo": null,
      "profile_photo_url": "https://crm.renewhairandskincare.com/images/default-avatar.svg",
      "designation": "Branch Manager",
      "department": "Operations",
      "branch": { "id": 3, "name": "Bengaluru" },
      "reporting_to": "Branch Head",
      "join_date": "2026-12-01",
      "employment_type": "Full Time",
      "is_wfh": 1,
      "status": "Onboarding",
      "role_name": "Branch Manager",
      "pan": "ABCDE1234F",
      "aadhaar_last4": "3453",
      "uan": null,
      "bank_name": null,
      "account_no_masked": null,
      "ifsc": null,
      "salary": {
        "basic": 9000,
        "hra": 3600,
        "conveyance": 1600,
        "special": 3800,
        "pf_percent": 12,
        "esi_applicable": true,
        "professional_tax": 0
      },
      "monthly_gross": 18000,
      "monthly_net": 16785,
      "annual_ctc": 235980
    }
  }
}
```

## 4. Update profile

`PUT employee/profile`. Only these fields can be changed from the app.

Request
```json
{
  "name": "Raja sathyavan.S",
  "gender": "Male",
  "dob": "1996-05-14",
  "blood_group": "O+",
  "phone": "8526707525",
  "secondary_phone": "9876543210",
  "email": "rajasathyavan1996@gmail.com",
  "address": "Madurai, Tamil Nadu, IND",
  "emergency_contact": "9123456780"
}
```

Response 200: same shape as **3. Get profile** (the updated `user`).

Response 422
```json
{ "success": false, "message": "Validation failed", "errors": { "phone": ["Enter a valid 10-digit mobile number"] } }
```

---

## 5. Dashboard numbers

`GET branch-manager/dashboard`. Role: Branch Manager.

Response 200
```json
{
  "success": true,
  "message": "OK",
  "data": {
    "date": "2026-11-26",
    "staff":      { "total": 18, "present": 15, "on_leave": 2, "late": 1 },
    "walk_ins":   { "today": 42, "new": 17, "returning": 25, "yesterday": 37 },
    "bills":      { "generated": 36, "pending": 4, "cancelled": 1 },
    "treatments": { "done": 28, "in_progress": 5, "scheduled": 12 },
    "products":   { "sold": 64, "low_stock": 6, "out_of_stock": 2 },
    "payments":   { "collected": 184500, "cash": 42000, "card": 61500, "upi": 81000, "due": 12800 },
    "pending_approvals": 5,
    "unread_notifications": 3
  }
}
```

## 6. Card details (full list)

`GET branch-manager/sections/{key}`

`key` is one of: `attendance`, `walkIn`, `bill`, `treatment`, `product`, `payment`

Response 200 (example: `bill`)
```json
{
  "success": true,
  "message": "OK",
  "data": {
    "key": "bill",
    "records": [
      {
        "id": "b1",
        "title": "INV-2041 · Anitha M",
        "subtitle": "PRP therapy · 10:50 AM",
        "value": "₹8,500",
        "status": { "label": "Paid", "tone": "green" }
      }
    ]
  }
}
```

Record fields: `id`, `title`, `subtitle` (text), `value` (optional text on the right),
`status` (optional): `label` text, `tone` = `green` | `orange` | `red` | `blue` | `gray`.

---

## 7. Notifications list

`GET notifications`

Response 200
```json
{
  "success": true,
  "message": "OK",
  "data": {
    "unread_count": 3,
    "notifications": [
      {
        "id": 101,
        "title": "Staff leave request",
        "body": "A nurse requested leave for tomorrow.",
        "created_at": "2026-11-26T05:10:00Z",
        "read": false,
        "approval_type": "leave"
      }
    ]
  }
}
```

`approval_type`: `leave` | `bill` | `product` | `null`.
When set, tapping the notification opens the Approvals screen on that tab.

## 8. Mark one read

`POST notifications/{id}/read`  ·  body: none

```json
{ "success": true, "message": "Marked as read" }
```

## 9. Mark all read

`POST notifications/read-all`  ·  body: none

```json
{ "success": true, "message": "All marked as read" }
```

---

## 10. Approvals list

`GET approvals?type=leave&status=pending`

| Query | Values | Default |
|---|---|---|
| `type` | `leave`, `bill`, `product` | all types |
| `status` | `pending`, `approved`, `rejected` | all statuses |

Response 200
```json
{
  "success": true,
  "message": "OK",
  "data": {
    "pending_count": 5,
    "approvals": [
      {
        "id": 21,
        "type": "leave",
        "title": "Casual leave · 2 days",
        "subtitle": "Priya Nair · Dermatologist",
        "requested_by": "Priya Nair",
        "created_at": "2026-11-26T03:00:00Z",
        "highlight": "2 days",
        "status": "pending",
        "details": [
          { "label": "From", "value": "27 Nov 2026" },
          { "label": "To", "value": "28 Nov 2026" },
          { "label": "Reason", "value": "Family function" },
          { "label": "Leave balance", "value": "6 days" }
        ]
      }
    ]
  }
}
```

`details` is a free list of `label` / `value`, so each type can send its own rows
(leave: dates and reason · bill: amount, discount · product: stock and quantity).

## 11. Approve

`POST approvals/{id}/approve`

Request (optional)
```json
{ "remarks": "Approved" }
```

Response 200
```json
{ "success": true, "message": "Request approved", "data": { "id": 21, "status": "approved" } }
```

## 12. Reject

`POST approvals/{id}/reject`

Request
```json
{ "remarks": "Not enough staff on that day" }
```

Response 200
```json
{ "success": true, "message": "Request rejected", "data": { "id": 21, "status": "rejected" } }
```

Already decided request (409)
```json
{ "success": false, "message": "This request is already approved." }
```

---

## 13. Attendance today

`GET attendance/today`

Response 200
```json
{
  "success": true,
  "message": "OK",
  "data": {
    "marked": true,
    "check_in": {
      "id": 5001,
      "at": "2026-11-26T03:32:10Z",
      "latitude": 12.9716,
      "longitude": 77.5946,
      "accuracy": 8.5,
      "address": "MG Road, Bengaluru, Karnataka"
    },
    "check_out": null,
    "worked_minutes": 185,
    "allowed_radius_m": 100
  }
}
```

Not marked yet: `"marked": false, "check_in": null`.

## 14. Mark attendance (check-in)

`POST attendance/check-in`

Request
```json
{
  "latitude": 12.9716,
  "longitude": 77.5946,
  "accuracy": 8.5,
  "mocked": false,
  "address": "MG Road, Bengaluru, Karnataka",
  "device_name": "Samsung SM-A546E"
}
```

Response 200
```json
{
  "success": true,
  "message": "Attendance marked",
  "data": { "id": 5001, "at": "2026-11-26T03:32:10Z", "type": "check_in" }
}
```

Response 422 (for example fake GPS, or outside the branch radius)
```json
{ "success": false, "message": "You are outside the allowed area." }
```

## 15. Check-out (logout / auto logout)

`POST attendance/check-out`

Request
```json
{
  "reason": "logout",
  "latitude": 12.9716,
  "longitude": 77.5946,
  "accuracy": 9
}
```

`reason`: `logout` (user logged out) | `auto_logout` (left the allowed range).
`latitude`, `longitude`, `accuracy` may be `null` when location is not available.

Response 200
```json
{
  "success": true,
  "message": "Checked out",
  "data": { "id": 5002, "at": "2026-11-26T12:00:00Z", "type": "logout", "worked_minutes": 508 }
}
```

## 16. Attendance history

`GET attendance/history?page=1&per_page=20`. Newest first.

Response 200
```json
{
  "success": true,
  "message": "OK",
  "data": {
    "events": [
      {
        "id": 5002,
        "type": "logout",
        "at": "2026-11-26T12:00:00Z",
        "latitude": 12.9716,
        "longitude": 77.5946,
        "accuracy": 9,
        "mocked": false,
        "address": "MG Road, Bengaluru, Karnataka"
      },
      {
        "id": 5001,
        "type": "check_in",
        "at": "2026-11-26T03:32:10Z",
        "latitude": 12.9716,
        "longitude": 77.5946,
        "accuracy": 8.5,
        "mocked": false,
        "address": "MG Road, Bengaluru, Karnataka"
      }
    ],
    "pagination": { "page": 1, "per_page": 20, "total": 46, "last_page": 3 }
  }
}
```

`type`: `login` | `check_in` | `logout` | `auto_logout`.
