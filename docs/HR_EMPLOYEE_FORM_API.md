# HR — Add / Edit Employee API

Only the endpoints added for the **Add Employee / Edit Employee** wizard. Existing HR endpoints (employee list, detail, attendance, leave, payroll ...) are unchanged and not repeated here.

Base URL: `https://crm.renewhairandskincare.com/api/employee/{role_id}`
Envelope: `{ "success": true, "code": 200, "message": "OK", "data": {}, "meta": {}, "errors": null }`
Wire format is `snake_case`. The app converts to camelCase itself. No mock data: every dropdown, saved value and salary figure comes from these endpoints.
Validation errors: HTTP `422`, `errors: { "field": ["message"] }`, and `message` holds the first error (the app shows `message`).

## 1. Flow in the app

The wizard has 5 steps. **Each step is saved when the user taps "Save & next".**

| # | Step key | Screen | API call |
|---|---|---|---|
| 1 | `personal` | Personal Details | `POST /hr/employees` (new) or `PUT /hr/employees/{id}/steps/personal` (edit) |
| 2 | `job` | Job Details | `PUT /hr/employees/{id}/steps/job` |
| 3 | `kyc` | KYC Document | `PUT /hr/employees/{id}/steps/kyc` (+ file upload calls) |
| 4 | `statutory` | Statutory & Bank | `PUT /hr/employees/{id}/steps/statutory` |
| 5 | `salary` | Salary Structure | `PUT /hr/employees/{id}/steps/salary` (finishes the employee) |

Extra calls: form load, salary preview (while typing), photo upload, KYC document upload / delete.

Total endpoints: **9**.

Behaviour the backend must follow:
- Step 1 creates the employee as `status: "draft"` and returns its `id`. Steps 2-4 update it. After step 5 the status becomes `Active` (or `Onboarding` when the employee comes from a hired recruitment candidate) and `completed` is `true`.
- Every save returns the **whole employee form** (same shape as `GET /hr/employees/form`), so the app never merges partial state.
- A draft employee must **not** appear in `GET /hr/employees` (or must appear with `status: "Draft"`), and must not be paid in payroll until completed.
- Editing: the app opens `GET /hr/employees/form?id={id}` and can save any step again; there is no step lock.

---

## 2. `GET /hr/employees/form`   (add)  |   `GET /hr/employees/form?id={id}`   (edit)

Dropdown lists + saved values in one call. For add, `employee` holds empty values and `id` is `null`.

> Route note: register `hr/employees/form` **before** `hr/employees/{id}` so `form` is not read as an id. Same for `hr/employees/salary-preview`.

Response `data`:
```json
{
  "lookups": {
    "genders":          [{ "value": "male", "label": "Male" }, { "value": "female", "label": "Female" }, { "value": "other", "label": "Other" }],
    "blood_groups":     [{ "value": "O+", "label": "O+" }, { "value": "A+", "label": "A+" }],
    "employee_types":   [{ "value": "staff", "label": "Staff" }, { "value": "doctor", "label": "Doctor" }],
    "designations":     [{ "value": "4", "label": "Admin" }, { "value": "7", "label": "Telecaller" }],
    "departments":      [{ "value": "1", "label": "Clinical" }, { "value": "2", "label": "Front Office" }, { "value": "3", "label": "Tele Calling" }, { "value": "4", "label": "Sales" }, { "value": "5", "label": "Accounts" }, { "value": "6", "label": "HR" }, { "value": "7", "label": "Operations" }, { "value": "8", "label": "SEO" }, { "value": "9", "label": "Marketing" }, { "value": "10", "label": "Customer Support" }],
    "belongs_to":       [{ "value": "branch", "label": "Branch" }, { "value": "franchise", "label": "Franchise" }],
    "branches":         [{ "value": "3", "label": "Bengaluru" }, { "value": "4", "label": "Chennai" }],
    "franchises":       [{ "value": "9", "label": "Saravanapatti" }, { "value": "10", "label": "Tenkasi" }],
    "employment_types": [{ "value": "full_time", "label": "Full Time" }, { "value": "part_time", "label": "Part Time" }, { "value": "contract", "label": "Contract" }, { "value": "intern", "label": "Intern" }],
    "work_modes":       [{ "value": "office", "label": "Office (WFO)" }, { "value": "home", "label": "Home (WFH)" }],
    "referral_sources": [{ "value": "employee", "label": "Employee" }, { "value": "agency", "label": "Agency" }, { "value": "job_portal", "label": "Job Portal" }, { "value": "walk_in", "label": "Walk-in" }, { "value": "social_media", "label": "Social Media" }, { "value": "other", "label": "Other" }],
    "kyc_types":        [{ "value": "aadhaar", "label": "Aadhaar" }, { "value": "pan", "label": "PAN" }, { "value": "passport", "label": "Passport" }, { "value": "driving_licence", "label": "Driving Licence" }, { "value": "voter_id", "label": "Voter ID" }, { "value": "address_proof", "label": "Address Proof" }, { "value": "education_certificate", "label": "Education Certificate" }, { "value": "experience_letter", "label": "Experience Letter" }, { "value": "other", "label": "Other" }],
    "reporting_to":     [{ "value": "12", "label": "Meena (Manager)" }]
  },
  "employee": {
    "id": 31,
    "code": "RNG-EMP-1004",
    "status": "draft",
    "completed": false,
    "current_step": "job",
    "personal": {
      "photo_url": "https://.../photos/31.jpg",
      "name": "Pooja Admin", "type": "staff", "gender": "female", "dob": "1995-03-14",
      "mobile": "8454545454", "email": "pooja@renewplus.in", "blood_group": "O+",
      "secondary_mobile": null, "emergency_contact": "Mother - 9876543210", "address": "12, Main Road"
    },
    "job": {
      "designation_id": "4", "department_id": "1", "belongs_to": "branch", "location_ids": ["3"],
      "joining_date": "2026-11-19", "employment_type": "full_time", "work_mode": "office", "reporting_to": "12",
      "referral_source": null, "referred_by": null, "referrer_mobile": null
    },
    "kyc": {
      "document_type": "aadhaar", "document_number": "123456789012",
      "documents": [
        { "id": 8, "type": "aadhaar", "type_label": "Aadhaar", "number": "123456789012", "name": "aadhaar.jpg", "size": "240 KB", "url": "https://.../kyc/8.jpg" }
      ]
    },
    "statutory": { "pan": "ABCDE1234F", "aadhaar": "123456789012", "uan": null, "bank_name": null, "account_no": null, "ifsc": null },
    "salary": { "gross": 20000, "basic": 10000, "hra": 4000, "conveyance": 1600, "special_allowance": 4400, "professional_tax": 0 }
  },
  "salary_summary": { "gross": 20000, "pf": 1200, "esi": 150, "net_take_home": 18650, "annual_ctc": 262200, "warnings": [] }
}
```
Rules:
- `value` is always a string. `password` is **never** returned.
- Dates are ISO `YYYY-MM-DD` on the wire; the app shows `DD-MM-YYYY`.
- `statutory.pan` and `statutory.aadhaar` are read-only: the server fills them from the KYC documents (PAN from a `pan` document number, Aadhaar from the `aadhaar` number).
- `lookups.reporting_to` = active employees allowed to be a reporting manager (id + "Name (Designation)").
- Lookups must be limited to what the logged-in role may use (e.g. a branch manager only sees their own branches).

Errors: `404` unknown `id`, `403` no permission.

---

## 3. Step 1 — Personal details

### Create: `POST /hr/employees`
### Edit:   `PUT /hr/employees/{id}/steps/personal`

Request:
```json
{
  "name": "Pooja Admin",
  "type": "staff",
  "gender": "female",
  "dob": "1995-03-14",
  "mobile": "8454545454",
  "email": "pooja@renewplus.in",
  "blood_group": "O+",
  "secondary_mobile": null,
  "emergency_contact": "Mother - 9876543210",
  "address": "12, Main Road",
  "password": "secret123",
  "password_confirmation": "secret123"
}
```
Validation:
| Field | Rule |
|---|---|
| `name` | required, max 120 |
| `type` | optional, one of `lookups.employee_types` |
| `gender` | optional, one of `lookups.genders` |
| `dob` | optional, date, in the past, employee age >= 16 |
| `mobile` | required, 10 digits, unique among employees |
| `email` | optional, e-mail, unique among employees |
| `blood_group` | optional, one of `lookups.blood_groups` |
| `secondary_mobile` | optional, 10 digits |
| `password` | **required on create**, min 6, must match `password_confirmation`. On edit: optional, only changes the password when sent |

Response `201` (create) / `200` (edit): `data` = `{ "employee": { ...as in §2... }, "salary_summary": { ... } }`.
On create: `id`, `code` (auto, e.g. `RNG-EMP-1004`), `status: "draft"`, `current_step: "job"`.

---

## 4. Step 2 — Job details

`PUT /hr/employees/{id}/steps/job`
```json
{
  "designation_id": "4",
  "department_id": "1",
  "belongs_to": "branch",
  "location_ids": ["3", "4"],
  "joining_date": "2026-11-19",
  "employment_type": "full_time",
  "work_mode": "office",
  "reporting_to": "12",
  "referral_source": "employee",
  "referred_by": "Ravi",
  "referrer_mobile": "9876543210"
}
```
| Field | Rule |
|---|---|
| `designation_id` | required, in `lookups.designations` |
| `department_id` | optional |
| `belongs_to` | required, `branch` or `franchise` |
| `location_ids` | required, at least 1; ids must belong to `branches` when `belongs_to=branch`, to `franchises` when `franchise` |
| `joining_date` | required, date |
| `employment_type`, `work_mode` | optional, from lookups |
| `reporting_to` | optional, an employee id; cannot be the employee itself |
| `referral_source` | optional, from lookups; `referred_by` / `referrer_mobile` only meaningful when a source is chosen. `referrer_mobile`: 10 digits |

Response: whole `employee` (as §2), `current_step: "kyc"`.

---

## 5. Step 3 — KYC document

### 5.1 Save the document type and number
`PUT /hr/employees/{id}/steps/kyc`
```json
{ "document_type": "aadhaar", "document_number": "123456789012" }
```
| Field | Rule |
|---|---|
| `document_type` | required, in `lookups.kyc_types` |
| `document_number` | required; for `aadhaar` exactly 12 digits; for `pan` format `AAAAA9999A`; otherwise free text max 40 |

On save the server copies Aadhaar / PAN into `statutory.aadhaar` / `statutory.pan`.
Response: whole `employee`, `current_step: "statutory"`.

### 5.2 Upload a file — `POST /hr/employees/{id}/documents`   (`multipart/form-data`)
| Part | Type | Rule |
|---|---|---|
| `type` | text | required, in `lookups.kyc_types` |
| `number` | text | required |
| `file` | file | required, `image/jpeg`, `image/png`, `application/pdf` (the app sends a camera or gallery image, or a PDF from the file browser), max **1 MB** |

Response `201`:
```json
{ "data": { "item": { "id": 8, "type": "aadhaar", "type_label": "Aadhaar", "number": "123456789012", "name": "aadhaar.jpg", "size": "240 KB", "url": "https://.../kyc/8.jpg" } } }
```
The app calls this immediately when the user picks the file (it needs the employee `id`, which exists after step 1).
Errors: `422` wrong type / too large (`message`: "File must be under 1 MB").

### 5.3 Remove a file — `DELETE /hr/employees/{id}/documents/{document_id}`
Response `200`: `{ "success": true, "message": "Deleted" }`.

---

## 6. Step 4 — Statutory & bank

`PUT /hr/employees/{id}/steps/statutory`
```json
{ "uan": "100200300400", "bank_name": "HDFC Bank", "account_no": "50100234567890", "ifsc": "HDFC0001234" }
```
| Field | Rule |
|---|---|
| `uan` | optional, 12 digits |
| `bank_name` | optional, max 80 |
| `account_no` | optional, 9-20 digits |
| `ifsc` | optional, `^[A-Z]{4}0[A-Z0-9]{6}$` |

`pan` and `aadhaar` are **not accepted** here (read-only, from KYC). Response: whole `employee`, `current_step: "salary"`.

---

## 7. Step 5 — Salary structure

### 7.1 Live preview — `POST /hr/employees/salary-preview`
Called (debounced, ~0.5 s) while the user types a salary field. Nothing is saved. The server does the split and statutory maths, so the app has no formulas.

Request (send `null` for fields not filled):
```json
{
  "changed": "gross",
  "gross": 20000,
  "basic": null,
  "hra": null,
  "conveyance": null,
  "special_allowance": null,
  "professional_tax": null
}
```
`changed` is the field the user just edited: `gross | basic | hra | conveyance | special_allowance | professional_tax`.
- `changed = gross` → server re-splits all components from gross (company rule: e.g. basic 50 %, HRA 40 % of basic, conveyance, special allowance = remainder).
- any other field → server keeps that value, recomputes `special_allowance` as the balancing component, and adds a `warnings` entry if the sum would exceed gross.

Response:
```json
{
  "data": {
    "components": { "gross": 20000, "basic": 10000, "hra": 4000, "conveyance": 1600, "special_allowance": 4400, "professional_tax": 0 },
    "summary": { "gross": 20000, "pf": 1200, "esi": 150, "net_take_home": 18650, "annual_ctc": 262200, "warnings": [] }
  }
}
```
`pf` = employee PF (12 % of basic), `esi` per ESI rule, `net_take_home` = gross − pf − esi − professional_tax, `annual_ctc` includes employer contributions.

### 7.2 Save — `PUT /hr/employees/{id}/steps/salary`
```json
{ "gross": 20000, "basic": 10000, "hra": 4000, "conveyance": 1600, "special_allowance": 4400, "professional_tax": 0 }
```
| Field | Rule |
|---|---|
| `gross` | required, > 0 |
| components | optional numbers >= 0; their sum must equal `gross` (otherwise `422`, "Components must add up to gross") |

This is the last step: the server marks the employee complete (`completed: true`, `status: "Active"` or `"Onboarding"`), creates the login, and returns the whole `employee` + `salary_summary`. The app then shows "Employee added" and returns to the list.

---

## 8. Photo — `POST /hr/employees/{id}/photo`   (`multipart/form-data`)
| Part | Rule |
|---|---|
| `file` | required, `image/jpeg`, `image/png`, `image/webp`, max 1 MB |

Response `200`: `{ "data": { "photo_url": "https://.../photos/31.jpg" } }`.
The app picks the photo (camera or gallery) on step 1. For a new employee it uploads right after step 1 is saved, because the `id` only exists then.

---

## 9. Permissions
| Action | Permission |
|---|---|
| Open form, list lookups | `hr.employees.create` (add) / `hr.employees.edit` (edit) |
| Save steps, upload, delete document | same as above |
| Salary step | additionally `hr.payroll.manage` (suggested; if missing, return `403` for the salary step) |

Roles: `admin`, `hr`. `403` → the app shows the message from the server.

---

## 10. Data model (suggested)
```
employees: id, code, status(draft|Active|Onboarding|On Notice), current_step, completed_at,
           name, type, gender, dob, mobile, email, blood_group, secondary_mobile, emergency_contact,
           address, photo_path, password_hash,
           designation_id, department_id, belongs_to, joining_date, employment_type, work_mode,
           reporting_to, referral_source, referred_by, referrer_mobile,
           uan, bank_name, account_no, ifsc, pan, aadhaar,
           gross, basic, hra, conveyance, special_allowance, professional_tax
employee_locations: employee_id, location_type(branch|franchise), location_id
employee_documents: id, employee_id, type, number, file_path, original_name, size
```

## 11. Test checklist (curl)
```bash
B=https://crm.renewhairandskincare.com/api/employee/$ROLE
H="Authorization: Bearer $TOKEN"
curl -H "$H" "$B/hr/employees/form"
curl -H "$H" -H 'Content-Type: application/json' -X POST "$B/hr/employees" -d '{"name":"Test","mobile":"9000000001","password":"secret1","password_confirmation":"secret1"}'
curl -H "$H" -F file=@p.jpg "$B/hr/employees/31/photo"
curl -H "$H" -H 'Content-Type: application/json' -X PUT "$B/hr/employees/31/steps/job" -d '{"designation_id":"4","belongs_to":"branch","location_ids":["3"],"joining_date":"2026-11-19"}'
curl -H "$H" -H 'Content-Type: application/json' -X PUT "$B/hr/employees/31/steps/kyc" -d '{"document_type":"aadhaar","document_number":"123456789012"}'
curl -H "$H" -F type=aadhaar -F number=123456789012 -F file=@aadhaar.jpg "$B/hr/employees/31/documents"
curl -H "$H" -X DELETE "$B/hr/employees/31/documents/8"
curl -H "$H" -H 'Content-Type: application/json' -X PUT "$B/hr/employees/31/steps/statutory" -d '{"uan":"100200300400","ifsc":"HDFC0001234"}'
curl -H "$H" -H 'Content-Type: application/json' -X POST "$B/hr/employees/salary-preview" -d '{"changed":"gross","gross":20000}'
curl -H "$H" -H 'Content-Type: application/json' -X PUT "$B/hr/employees/31/steps/salary" -d '{"gross":20000,"basic":10000,"hra":4000,"conveyance":1600,"special_allowance":4400,"professional_tax":0}'
curl -H "$H" "$B/hr/employees/form?id=31"
```
Expected: each save returns the whole `employee` with the new `current_step`; the final save returns `completed: true`.
