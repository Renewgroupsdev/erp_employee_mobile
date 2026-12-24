# Treatment Management · API Contract

Base URL `https://crm.renewhairandskincare.com/api/employee/`

Same rules as `API_COMPLETE_GUIDE.md`: every path lives under the role id (`{base}/{role_id}/treatments`), the app sends `Authorization: Bearer <token>` and `X-Role-Id: <role_id>`, every response uses the envelope `{ success, code, message, data, meta, errors }`, keys are snake_case.

The app screens (`Treatments`, `TreatmentForm`) read **only** these responses. There is no mock data: if an endpoint is missing, the screen shows its error state with a Retry button.

| # | Method | Path | Name | Permission |
|---|---|---|---|---|
| 1 | GET | `treatments` | List treatments (+ stats + filters + capabilities) | `treatments.list` |
| 2 | GET | `treatments/form` | Form lookups (+ saved values when `?id=`) | `treatments.create` or `treatments.update` or `treatments.view` |
| 3 | GET | `treatments/{id}` | View one treatment | `treatments.view` |
| 4 | POST | `treatments` | Create | `treatments.create` |
| 5 | PUT | `treatments/{id}` | Update (also used to switch Active / Inactive) | `treatments.update` |
| 6 | DELETE | `treatments/{id}` | Delete | `treatments.delete` |

`export` is intentionally **not** part of this module (`capabilities.export` is always `false`).

---

## 0. Menu entry and permissions

Send this item in `auth/login` and `auth/bootstrap` → `menu` for every role that may see the screen:

```json
{
  "key": "treatmentManagement",
  "label": "Treatment Management",
  "icon": "box",
  "route": "Treatments",
  "permission": "treatments.list"
}
```

`route` must be exactly `Treatments` (the app opens its own screen; no `endpoint` needed).

Permissions to add to the role's `permissions` list:

```
treatments.list    treatments.view    treatments.create    treatments.update    treatments.delete
```

| Permission | Effect in the app |
|---|---|
| `treatments.list` | menu item and list screen |
| `treatments.create` | "Create" button (also `capabilities.create`) |
| `treatments.view` | eye button |
| `treatments.update` | pencil button |
| `treatments.delete` | bin button |

Buttons are driven by `items[].actions` and `capabilities` of the list response (section 1), which the server fills from these permissions. The app never decides by role name.

---

## 1. List treatments

`GET {base}/{role_id}/treatments`

Query (all optional):

| Param | Example | Meaning |
|---|---|---|
| `page` | `1` | page number, default 1 |
| `per_page` | `20` | page size, default 20, max 100 |
| `search` | `prp` | matches `name` or `description` (case-insensitive, contains) |
| `category` | `4` | a `category` filter option **value** (the category id) |
| `status` | `active` | `active` or `inactive` |
| `sort` | `name` | one of `name`, `total_price`, `max_sittings`, `created_at` (default `created_at`) |
| `order` | `desc` | `asc` or `desc` (default `desc`) |

`all` or an empty value means "no filter". Unknown `status` / `category` values → **422**.

Response 200:

```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "items": [
      {
        "id": "7",
        "name": "Advanced PRP Hair Treatment",
        "description": null,
        "category": "Hair",
        "category_id": "4",
        "max_sittings": 1,
        "status": "active",
        "base_price": 1187.29,
        "total_price": 1401,
        "materials_count": 2,
        "created_at": "2026-12-04T10:19:37+05:30",
        "actions": ["view", "edit", "delete"]
      }
    ],
    "stats": [
      { "key": "total",    "label": "Total treatments", "value": 1, "icon": "grid",  "tone": "blue",   "filled": true },
      { "key": "active",   "label": "Active",           "value": 1, "icon": "check", "tone": "green",  "filled": true },
      { "key": "inactive", "label": "Inactive",         "value": 0, "icon": "clock", "tone": "orange", "filled": true }
    ],
    "filters": [
      {
        "key": "category", "label": "Category", "type": "select", "icon": "filter", "value": "all",
        "options": [
          { "value": "all", "label": "All category" },
          { "value": "1", "label": "Beard",     "count": 0 },
          { "value": "2", "label": "Slimming",  "count": 0 },
          { "value": "3", "label": "Combo",     "count": 0 },
          { "value": "4", "label": "Hair",      "count": 1 },
          { "value": "5", "label": "Skin",      "count": 0 }
        ]
      },
      {
        "key": "status", "label": "Status", "type": "select", "icon": "filter", "value": "all",
        "options": [
          { "value": "all",      "label": "All status" },
          { "value": "active",   "label": "Active",   "count": 1 },
          { "value": "inactive", "label": "Inactive", "count": 0 }
        ]
      }
    ],
    "tabs": [],
    "capabilities": { "create": true, "edit": true, "delete": true, "export": false }
  },
  "meta": {
    "pagination": { "page": 1, "per_page": 20, "total": 1, "total_pages": 1, "has_more": false }
  },
  "errors": null
}
```

Field rules:

| Field | Type | Notes |
|---|---|---|
| `id` | string | record id |
| `name` | string | max 120 chars |
| `description` | string \| null | max 300 chars, `null` shows "No description added" |
| `category`, `category_id` | string | name and id of the category |
| `max_sittings` | integer | 1 to 50 |
| `status` | `"active"` \| `"inactive"` | |
| `base_price` | number | price before discount and GST |
| `total_price` | number | **final price incl. GST**, the value the list shows (section 7) |
| `materials_count` | integer | number of consumable rows |
| `actions` | string[] | subset of `view`, `edit`, `delete`: only the buttons the role may use |

Notes for the backend:
- `stats` count the **whole visible set** (after role scope, **before** `search` / `category` / `status` filters), so the cards do not jump while the user types. `filters[].options[].count` follow the same rule.
- `filters[category].options` = every category the role may use, in alphabetical order, so the dropdown always works even when the current page is empty.
- `capabilities.create` = the user has `treatments.create`. `capabilities.export` is always `false`.

---

## 2. Form lookups

`GET {base}/{role_id}/treatments/form`  (create screen)
`GET {base}/{role_id}/treatments/form?id=7`  (edit and view screens)

Returns everything the Create / Edit / View screen needs in one call: the dropdown data, and the saved values when `id` is given.

Response 200:

```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "lookups": {
      "categories": [
        { "value": "1", "label": "Beard" },
        { "value": "2", "label": "Slimming" },
        { "value": "3", "label": "Combo" },
        { "value": "4", "label": "Hair" },
        { "value": "5", "label": "Skin" }
      ],
      "discount_types": [
        { "value": "percentage", "label": "Percentage (%)" },
        { "value": "flat",       "label": "Flat amount (₹)" }
      ],
      "products": [
        { "value": "31", "label": "PRP kit",       "unit": "piece" },
        { "value": "32", "label": "Numbing cream", "unit": "ml" },
        { "value": "44", "label": "Serum vial",    "unit": "piece" }
      ],
      "default_gst_rate": 18
    },
    "values": {
      "id": "7",
      "name": "Advanced PRP Hair Treatment",
      "category_id": "4",
      "max_sittings": 1,
      "status": "active",
      "description": null,
      "base_price": 1187.29,
      "discount_type": "percentage",
      "discount": 0,
      "gst_rate": 18,
      "materials": [
        { "product_id": "31", "product_name": "PRP kit",       "unit": "piece", "qty": 1 },
        { "product_id": "32", "product_name": "Numbing cream", "unit": "ml",    "qty": 5 }
      ]
    }
  },
  "meta": {},
  "errors": null
}
```

- `values` is `null` (or missing) on create.
- `products` = active stock products the role may use. `unit` is shown next to the quantity box.
- A product used by this treatment but no longer active must still appear in `values.materials` (with `product_name`), so an old treatment never loses a row.
- `404` when `id` is outside the user's scope or missing.

---

## 3. View one treatment

`GET {base}/{role_id}/treatments/{id}`

Response 200: the full record with the price breakdown and materials.

```json
{
  "success": true,
  "code": "OK",
  "message": "OK",
  "data": {
    "item": {
      "id": "7",
      "name": "Advanced PRP Hair Treatment",
      "description": null,
      "category": "Hair",
      "category_id": "4",
      "max_sittings": 1,
      "status": "active",
      "base_price": 1187.29,
      "discount_type": "percentage",
      "discount": 0,
      "after_discount": 1187.29,
      "gst_rate": 18,
      "gst_amount": 213.71,
      "total_price": 1401,
      "materials_count": 2,
      "materials": [
        { "product_id": "31", "product_name": "PRP kit",       "unit": "piece", "qty": 1 },
        { "product_id": "32", "product_name": "Numbing cream", "unit": "ml",    "qty": 5 }
      ],
      "created_at": "2026-12-04T10:19:37+05:30",
      "updated_at": "2026-12-09T16:02:11+05:30",
      "actions": ["view", "edit", "delete"]
    }
  },
  "meta": {},
  "errors": null
}
```

(The app opens View and Edit through `treatments/form?id=`; this endpoint is for other screens and for checking the record.)

---

## 4. Create

`POST {base}/{role_id}/treatments`

| Body field | Type | Required | Rules |
|---|---|---|---|
| `name` | string | yes | 1 to 120 chars, unique per company (case-insensitive) |
| `category_id` | string | yes | must exist in `lookups.categories` |
| `max_sittings` | integer | yes | 1 to 50 |
| `status` | `"active"` \| `"inactive"` | no | default `active` |
| `description` | string \| null | no | max 300 chars |
| `base_price` | number | yes | greater than 0, max 2 decimals |
| `discount_type` | `"percentage"` \| `"flat"` | no | default `percentage` |
| `discount` | number | no | default 0. `percentage`: 0 to 100. `flat`: 0 to `base_price` |
| `gst_rate` | number | yes | 0 to 28 |
| `materials` | array | no | each `{ product_id, qty }`, no repeated `product_id`, `qty` greater than 0 |

Request:

```json
{
  "name": "Advanced PRP Hair Treatment",
  "category_id": "4",
  "max_sittings": 1,
  "status": "active",
  "description": null,
  "base_price": 1187.29,
  "discount_type": "percentage",
  "discount": 0,
  "gst_rate": 18,
  "materials": [
    { "product_id": "31", "qty": 1 },
    { "product_id": "32", "qty": 5 }
  ]
}
```

The server **ignores** any `total_price`, `after_discount`, `gst_amount` sent by the client and calculates them (section 7).

Response 201:

```json
{
  "success": true,
  "code": "CREATED",
  "message": "Created",
  "data": { "item": { "id": "7", "name": "Advanced PRP Hair Treatment", "total_price": 1401, "status": "active", "…": "same shape as section 3" } },
  "meta": {},
  "errors": null
}
```

---

## 5. Update

`PUT {base}/{role_id}/treatments/{id}`

Same body and rules as Create. The app always sends the **full** form, and `materials` **replaces** the saved list (a missing row is deleted). Sending only `{ "status": "inactive" }` must also work (partial update; other fields keep their values; `materials` untouched when the key is absent).

Response 200: `code: "UPDATED"`, `data.item` = section 3 shape.

Existing bookings, packages and bills keep the price they were created with; only new ones use the new price.

---

## 6. Delete

`DELETE {base}/{role_id}/treatments/{id}`

Response 200:

```json
{ "success": true, "code": "DELETED", "message": "Deleted", "data": { "id": "7", "deleted": true }, "meta": {}, "errors": null }
```

Response **409** when the treatment is already used (shown to the user as the alert text):

```json
{ "success": false, "code": "CONFLICT", "message": "This treatment is used in 3 appointments. Mark it Inactive instead.", "data": null, "errors": null }
```

---

## 7. Price calculation (server is the source of truth)

The app shows a live preview with the **same** formula. Round every step to 2 decimals (half up).

```
discount_amount = percentage ? base_price × discount / 100 : discount
after_discount  = base_price − discount_amount
gst_amount      = after_discount × gst_rate / 100
total_price     = after_discount + gst_amount
```

Example: `base_price 1000`, `percentage 10`, `gst_rate 18` → `after_discount 900.00`, `gst_amount 162.00`, `total_price 1062.00`.

Example: `base_price 1187.29`, discount `0`, `gst_rate 18` → `after_discount 1187.29`, `gst_amount 213.71`, `total_price 1401.00`.

If the preview in the app and `total_price` of the saved record ever differ, the backend formula is wrong.

---

## 8. Errors (all endpoints)

| HTTP | `code` | When |
|---|---|---|
| 401 | `UNAUTHENTICATED` | token missing or expired (app returns to Login) |
| 403 | `FORBIDDEN` | role lacks the permission; body adds `"required_permission": "treatments.update"` |
| 404 | `NOT_FOUND` | no such treatment, or outside the user's scope |
| 409 | `CONFLICT` | delete of a treatment in use; duplicate name on create / update |
| 422 | `VALIDATION_ERROR` | `errors` = `{ "field": ["message"] }` |
| 500 | `SERVER_ERROR` | unexpected |

422 example:

```json
{
  "success": false,
  "code": "VALIDATION_ERROR",
  "message": "Please fix the highlighted fields.",
  "data": null,
  "errors": {
    "name": ["Enter the treatment name."],
    "base_price": ["Base price must be greater than 0."],
    "materials.1.product_id": ["This product is already added."]
  }
}
```

409 duplicate name: `"message": "A treatment named “Advanced PRP Hair Treatment” already exists."`

The app shows `message` in an alert; field messages are also checked on the device before sending (same rules as section 4), so 422 only appears when the data really conflicts with the server.

---

## 9. Roles and scope

Treatments are company-wide catalogue data. Suggested defaults (confirm with the business owner):

| Role | list / view | create / edit | delete | Scope |
|---|---|---|---|---|
| Admin | yes | yes | yes | all treatments |
| Branch Manager | yes | no | no | all treatments (read only) |
| Staff / Telecaller | no menu item | no | no | none |

The only thing that changes by role is the **permission list**, which drives `items[].actions`, `capabilities` and the `menu` item.

---

## 10. Data model (suggested)

```
treatments
  id, name (unique), category_id → treatment_categories.id, max_sittings,
  status (active|inactive), description,
  base_price, discount_type, discount, gst_rate,
  after_discount, gst_amount, total_price,        -- stored, recalculated on every save
  created_by, created_at, updated_at, deleted_at

treatment_materials
  id, treatment_id → treatments.id, product_id → products.id, qty (decimal 10,2)
  UNIQUE (treatment_id, product_id)

treatment_categories
  id, name            -- Beard, Slimming, Combo, Hair, Skin
```

---

## 11. How to check the whole flow

Replace `$B` with the base URL, `$R` with the role id, `$T` with the token.

```bash
H=(-H "Authorization: Bearer $T" -H "X-Role-Id: $R" -H "Content-Type: application/json")

# 1  list, stats and filters
curl "${H[@]}" "$B/$R/treatments?page=1&per_page=20"
# 2  filter + search
curl "${H[@]}" "$B/$R/treatments?category=4&status=active&search=prp"
# 3  form lookups (create) and saved values (edit / view)
curl "${H[@]}" "$B/$R/treatments/form"
curl "${H[@]}" "$B/$R/treatments/form?id=7"
# 4  create
curl "${H[@]}" -X POST "$B/$R/treatments" -d '{"name":"Test PRP","category_id":"4","max_sittings":3,"base_price":1000,"discount_type":"percentage","discount":10,"gst_rate":18,"materials":[{"product_id":"31","qty":1}]}'
# 5  update (switch to inactive)
curl "${H[@]}" -X PUT "$B/$R/treatments/7" -d '{"status":"inactive"}'
# 6  delete
curl "${H[@]}" -X DELETE "$B/$R/treatments/7"
```

Checklist (each line should be true):

- [ ] List returns `items`, `stats` (3 cards), `filters` (category, status), `capabilities` and `meta.pagination`.
- [ ] `stats.total` = `active` + `inactive`, and does not change when `search` / `category` / `status` is sent.
- [ ] `search=prp` returns only treatments whose name or description contains "prp".
- [ ] `category=4` and `status=inactive` each narrow `items` and `meta.pagination.total`.
- [ ] `all` or an empty `category` / `status` returns everything.
- [ ] A role without `treatments.update` gets `"actions": ["view"]` and `capabilities.edit = false`; `PUT` returns 403.
- [ ] `form` (create) has `values: null`; `form?id=7` has `values` with `materials`.
- [ ] Create with `base_price 1000`, 10 % discount, GST 18 returns `total_price 1062`.
- [ ] Create with `discount_type flat` and `discount` greater than `base_price` returns 422 on `discount`.
- [ ] Create with the same product twice in `materials` returns 422.
- [ ] Create with a name that exists returns 409.
- [ ] Update replaces `materials` (a removed row is gone) and returns the new `total_price`.
- [ ] Delete of a treatment used in appointments returns 409 with a readable `message`; delete of an unused one returns `deleted: true` and the list `total` drops by 1.
- [ ] `treatments/999999` and `treatments/form?id=999999` return 404.
- [ ] No token → 401; wrong `X-Role-Id` → 403.
