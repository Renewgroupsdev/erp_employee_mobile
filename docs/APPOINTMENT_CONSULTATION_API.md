# Appointment & Consultation API

Base URL: `https://crm.renewhairandskincare.com/api/employee/{role_id}`
All responses use the envelope:

```json
{ "success": true, "code": 200, "message": "OK", "data": {}, "meta": {}, "errors": null }
```

Wire format is `snake_case`. The app converts to camelCase. No mock data is used: every dropdown, slot, doctor, schema field and price comes from these endpoints.
Validation errors: HTTP 422, `errors: { "field": ["message"] }`.

---

## 1. Appointment form (Add + Edit)

### 1.1 `GET /appointments/form`  (add) / `GET /appointments/form?id={id}` (edit)

Returns lookups and the initial values in one call. For edit, `values` is pre-filled.

```json
{
  "success": true,
  "data": {
    "lookups": {
      "genders": [{ "value": "male", "label": "Male" }, { "value": "female", "label": "Female" }, { "value": "other", "label": "Other" }],
      "sources": [{ "value": "walk_in", "label": "Walk-in" }, { "value": "instagram", "label": "Instagram" }],
      "kinds": [{ "value": "branch", "label": "Branch" }, { "value": "franchise", "label": "Franchise" }],
      "locations": {
        "branch": [{ "value": "3", "label": "Anna Nagar" }],
        "franchise": [{ "value": "9", "label": "Madurai Franchise" }]
      },
      "slot_minutes": 30,
      "booking_window_days": 30,
      "default_kind": "branch",
      "default_location_id": "3"
    },
    "values": {
      "phone": "", "name": "", "email": "", "gender": "", "age": null,
      "address": "", "pincode": "", "source": "",
      "kind": "branch", "location_id": "3",
      "date": "2026-12-11", "time": "", "doctor_id": "", "notes": ""
    }
  }
}
```

### 1.2 `GET /appointments/lookup?phone={phone}`

Auto-fill when the phone matches an existing customer/lead.

```json
{ "data": { "found": true, "profile": { "name": "Ravi", "email": "r@x.com", "gender": "male", "age": 31, "address": "...", "pincode": "600001", "source": "walk_in" } } }
```
Not found: `{ "found": false, "profile": null }`.

### 1.3 `GET /appointments/availability?date=YYYY-MM-DD&kind=branch|franchise&location_id=3&exclude_id={id}`

`exclude_id` is sent on edit so the appointment's own slot is not shown as booked.

```json
{
  "data": {
    "slot_minutes": 30,
    "notice": null,
    "periods": [
      {
        "key": "morning", "label": "Morning", "range": "09:00 - 12:00", "free": 4,
        "slots": [
          { "time": "09:00", "state": "free", "doctors": [{ "value": "12", "label": "Dr. Meena" }] },
          { "time": "09:30", "state": "booked", "doctors": [] },
          { "time": "10:00", "state": "past", "doctors": [] },
          { "time": "10:30", "state": "no_doctor", "doctors": [] }
        ]
      }
    ]
  }
}
```
Slot `state`: `free | booked | past | no_doctor`. Only `free` slots are selectable; picking one fills the Doctor dropdown from that slot's `doctors`.

### 1.4 `POST /appointments`

Request:
```json
{
  "phone": "9876543210", "name": "Ravi", "email": "r@x.com", "gender": "male", "age": 31,
  "address": "...", "pincode": "600001", "source": "walk_in",
  "kind": "branch", "location_id": 3, "date": "2026-12-11", "time": "09:00",
  "doctor_id": 12, "notes": ""
}
```
Required: `phone, name, kind, location_id, date, time, doctor_id`. Response `201`: `{ "data": { "item": { "id": 501, "status": "scheduled", ... } } }`.
Errors: `422` invalid fields; `409` slot taken meanwhile (app reloads availability).

### 1.5 `PUT /appointments/{id}`
Same body and validation as POST. Only `status = scheduled` can be edited. Response: `{ "data": { "item": { ... } } }`.

### 1.6 Existing: `GET /appointments`, `DELETE /appointments/{id}` (cancel)
List card actions in the app: **Start/Consultation** (opens consultation), **Edit** (scheduled only), **Call**.

---

## 2. Consultation (5 steps)

Steps: `profile` → `clinical` → `treatment` → `payment` → `terms`.
Every write returns the **whole consultation** object, so the app replaces its state with the response.

### 2.1 `GET /appointments/{id}/consultation`

```json
{
  "data": {
    "consultation": {
      "id": 77, "appointment_id": 501,
      "status": "in_progress",
      "current_step": "profile",
      "title": "Consultation Form", "subtitle": "Ravi · 9876543210",
      "steps": [
        { "key": "profile", "label": "Profile & History", "state": "active" },
        { "key": "clinical", "label": "Clinical Examination", "state": "todo" },
        { "key": "treatment", "label": "Treatment", "state": "todo" },
        { "key": "payment", "label": "Payment", "state": "todo" },
        { "key": "terms", "label": "Terms & Invoice", "state": "todo" }
      ],
      "profile": {
        "name": "Ravi", "phone": "9876543210", "age": 31, "gender": "male", "email": "r@x.com",
        "source": "walk_in", "photo": null,
        "documents": [{ "id": 4, "name": "report.pdf", "url": "https://...", "size": 120344, "mime": "application/pdf" }]
      },
      "clinical": {
        "schema": [
          {
            "key": "scalp", "title": "Scalp Examination",
            "fields": [
              { "key": "hair_loss_pattern", "label": "Hair loss pattern", "type": "grade", "required": true,
                "options": [{ "value": "1", "label": "Norwood 1" }], "visible_when": null, "depends_on": null, "describe_on": null }
            ]
          }
        ],
        "values": { "hair_loss_pattern": "3" }
      },
      "treatment": {
        "items": [{ "treatment_id": "5", "sittings": 6, "gap_days": 15, "start_date": "2026-12-20" }],
        "suggestion": "Suggested: PRP x 6"
      },
      "payment": {
        "decision": "proceed",
        "price_lines": [{ "label": "PRP x 6", "amount": 18000 }],
        "total": 18000,
        "discount": { "enabled": false, "type": "percent", "value": 0, "reason": "", "status": "none", "approved_amount": 0, "manager_note": null },
        "mode": "upi",
        "mode_fields": { "reference": "" },
        "advance": 0, "min_advance": 3000,
        "free_consultation": false, "consultation_fee": 500, "default_consultation_fee": 500
      },
      "terms": {
        "sms_state": "pending", "sms_sent_at": null,
        "accepted_state": "pending", "accepted_at": null, "accepted_method": null,
        "invoice_state": "pending", "invoice_number": null, "invoice_url": null,
        "customer_state": "pending", "customer_id": null,
        "link": "https://.../terms/abc", "outcome": null
      }
    },
    "lookups": {
      "genders": [], "sources": [],
      "treatments": [{ "value": "5", "label": "PRP", "price_per_sitting": 3000, "max_sittings": 12, "default_gap_days": 15 }],
      "payment_modes": [
        { "value": "cash", "label": "Cash", "icon": "cash", "fields": [] },
        { "value": "upi", "label": "UPI", "icon": "upi", "fields": [{ "key": "reference", "label": "UPI Ref", "required": true, "placeholder": "Txn id" }] }
      ]
    }
  }
}
```

`status`: `in_progress | awaiting_terms | completed | nill_card`. Step `state`: `done | active | todo`.

#### Clinical schema semantics
Field `type`: `chips`, `select`, `text`, `textarea`, `number`, `number_group`, `grade`.
- `visible_when`: `{ "field": "key", "equals": "value" }` (or `in: []`) — show only when condition holds.
- `depends_on`: field key whose value filters/changes this field's options.
- `describe_on`: option values that reveal a free-text description box.
- Values dict is keyed by field `key`; `number_group` value is an object of sub-keys.

### 2.2 Save a step (each returns the whole `consultation`)

| Method | Path | Body |
|---|---|---|
| PUT | `/appointments/{id}/consultation/profile` | `{ name, age, gender, email, source }` |
| PUT | `/appointments/{id}/consultation/clinical` | `{ values: { ...schema field values } }` |
| PUT | `/appointments/{id}/consultation/treatment` | `{ items: [{ treatment_id, sittings, gap_days, start_date }] }` |
| PUT | `/appointments/{id}/consultation/payment` | `{ decision, discount?, mode, mode_fields, advance, free_consultation, consultation_fee }` |

`payment.decision`: `proceed | think | decline` (decline → `status: nill_card`).
Validation: `sittings ≤ max_sittings`; `advance ≥ min_advance` unless `free_consultation`; required `mode_fields` per chosen mode.

### 2.3 Discount approval
`POST /appointments/{id}/consultation/discount-request`
```json
{ "type": "percent", "value": 10, "reason": "Loyal customer" }
```
Sets `payment.discount.status` = `pending`; manager later sets `approved` (with `approved_amount`, `manager_note`) or `rejected`. App re-fetches the consultation to see the decision.

### 2.4 Files
- `POST /appointments/{id}/consultation/files` — `multipart/form-data`: `kind` (`photo | history_document`), `file`. Returns whole consultation.
- `DELETE /appointments/{id}/consultation/files/{file_id}` — returns whole consultation.

### 2.5 Terms & invoice
- `GET /appointments/{id}/consultation/terms` — returns `{ terms: {...} }` (poll for acceptance).
- `POST /appointments/{id}/consultation/terms/resend` — resend SMS with the terms link.
- `POST /appointments/{id}/consultation/terms/accept-in-person` — mark accepted in person (`accepted_method: "in_person"`); generates the invoice.

Terms state values: `sms_state` `pending|sent|failed`; `accepted_state` `pending|accepted`; `invoice_state` `pending|generated`; `customer_state` `pending|created`.

---

## 3. Permissions
Menu/permission keys come from the server menu. Expected: `appointments.list|create|edit|delete`, `consultations.view|edit`. Missing permission → `403`, button hidden in the app.

## 4. curl checklist
```bash
B=https://crm.renewhairandskincare.com/api/employee/$ROLE
H="Authorization: Bearer $TOKEN"
curl -H "$H" "$B/appointments/form"
curl -H "$H" "$B/appointments/lookup?phone=9876543210"
curl -H "$H" "$B/appointments/availability?date=2026-12-11&kind=branch&location_id=3"
curl -H "$H" -H 'Content-Type: application/json' -X POST "$B/appointments" -d '{...}'
curl -H "$H" "$B/appointments/501/consultation"
curl -H "$H" -H 'Content-Type: application/json' -X PUT "$B/appointments/501/consultation/clinical" -d '{"values":{}}'
curl -H "$H" -F kind=photo -F file=@p.jpg "$B/appointments/501/consultation/files"
curl -H "$H" -X POST "$B/appointments/501/consultation/terms/resend"
```

## 5. Backend notes
- Doctor list must be derived per slot (doctor free at that time, assigned to that branch/franchise).
- Availability must ignore the edited appointment (`exclude_id`).
- All consultation writes must return the full `consultation` so the client never merges partial state.
