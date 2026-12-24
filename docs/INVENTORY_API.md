# Inventory API (Products, Vendors, Purchase Management)

Every Inventory screen of the app (Product Management, Vendor Management, Purchase Management with its 5 tabs, request / approval / inward / transfer screens) loads **only** from these endpoints. There is no mock data left in the app.
Whatever the server sends decides what the screen shows: stat tiles, filters, tabs, row buttons, icons, colours, dropdown lists. The app has no hard-coded lists.

Base URL: `https://crm.renewhairandskincare.com/api/employee/{role_id}`  (the app puts the logged-in `role_id` in front of every path below)
Envelope: `{ "success": true, "code": 200, "message": "OK", "data": {}, "meta": {}, "errors": null }`
Wire format is `snake_case` (request bodies and responses). The app converts to camelCase itself.
Validation errors: HTTP `422`, `errors: { "field": ["message"] }`, and `message` holds the first error (the app shows `message`).
Auth: `Authorization: Bearer <token>` like every other module.

Total endpoints: **24** (index in section 13).

---

## 0. Shared structures

### 0.1 List response (products, vendors, every purchase tab)

Query: `page`, `per_page` (the app sends 20), `search`, `view` (purchase tabs only) and **one query parameter per filter** the server announced in `filters[].key` (value = chosen option `value`; empty = not sent).

`data`:
```json
{
  "items": [ { "id": 1 } ],
  "stats":   [ { "key": "total", "label": "Total products", "value": 6, "icon": "box", "tone": "blue" } ],
  "filters": [ { "key": "status", "label": "All Status", "type": "select", "value": "",
                 "options": [ { "value": "active", "label": "Active", "count": 5 } ] } ],
  "capabilities": { "create": true, "edit": true, "delete": true }
}
```
`meta`: `{ "pagination": { "page": 1, "per_page": 20, "total": 6, "total_pages": 1, "has_more": false } }`

| Field | Meaning |
|---|---|
| `stats[]` | The small tiles above the list. `value` is a number. Totals cover the **whole** filtered data set, not only the page. Empty array = no tiles. |
| `stats[].icon` | Icon key (see 0.3). Unknown key = grid icon. |
| `stats[].tone` | `blue` `green` `purple` `red` `orange`. Anything else = default colour. |
| `filters[]` | The pills under the search box. `label` is the text when nothing is chosen (e.g. "All Status"). `value` is the chosen option (echo of the query). Options differ by role. `count` is optional. |
| `capabilities.create` | `false` hides the "+ Add" button. (Purchase lists ignore it: their buttons come from `tabs[].action` and `items[].actions`.) |
| `search` | Matches the fields shown on the card (code, name, vendor, number ...). The app waits 400 ms after typing. |

### 0.2 Row buttons of purchase lists (`items[].actions`)
```json
"actions": [
  { "key": "view",    "label": "View",    "tone": "blue",  "icon": "eye" },
  { "key": "inward",  "label": "Inward",  "tone": "green", "icon": "box" },
  { "key": "approve", "label": "Approve", "tone": "green", "icon": "check", "screen": "PurchaseApproval" },
  { "key": "reject",  "label": "Reject",  "tone": "red",   "icon": "close",
    "confirm": { "title": "Reject this request?", "message": "The requester is told it was rejected.", "reason": "required" } }
]
```
The server sends **only the buttons this user may press on this record** (role + status). The app never decides.

| Field | Meaning |
|---|---|
| `key` | `view` opens the view screen (section 7). `inward` opens the inward screen (section 10). Any other key without `screen` is sent to the server (section 8). |
| `label` | Button text. |
| `tone` | `blue` `green` `red` `orange` `purple` `gray`: colour of the pill. |
| `icon` | Optional icon key (0.3). |
| `screen` | Optional. Opens that app screen with `{ tab, id }`. Known value: `PurchaseApproval`. |
| `confirm` | Optional. A dialog is shown first: `title`, `message`, `reason` = `required` (text box, must be filled) / `optional` / `none` (no text box). |

Tapping the card itself runs `view` when the row has a `view` action.

### 0.3 Icon keys the app knows
`home user users attendance calendar bell grid phone target clock check box building chart idCard map receipt refresh eye edit close cart hourglass wallet`
A new icon needs one line in the app (`navigation/dynamic/iconRegistry.tsx`); until then it falls back to a grid icon / no icon.

### 0.4 Tones for status pills (`status.tone`, `chip.tone`)
`green` `orange` `red` `blue` `purple` `gray`.

### 0.5 Rules for the backend
- Route order: register `.../form`, `.../tabs`, `.../transfers/form` **before** `.../{id}` so they are not read as ids.
- Money: numbers in forms (`unit_price`, `price` ...) are plain numbers; text shown as-is (`facts[].value`, `total_value`, `amount`) is **already formatted by the server** (e.g. `"₹442.50"`, `"19 Dec 2026"`).
- Dates in request bodies: `YYYY-MM-DD`.
- Ids may be numbers or strings; the app turns them into strings.
- Every write answers `{ success: true }` (an optional `data.item` is ignored unless said otherwise).

---

## 1. How the Inventory screens are found (menu)

The Inventory drawer item comes from the menu response (`route` or key `inventory`). Its **children** decide which sub screens exist. Each child is matched by its `key` / `endpoint` / `label` text:

| Text contains | Screen |
|---|---|
| `product` | Product Management |
| `vendor` or `supplier` | Vendor Management |
| `purchase` | Purchase Management |

Example child: `{ "key": "purchase_management", "label": "Purchase Management", "icon": "receipt", "permission": "inventory.purchase.view" }`.
If the Inventory item has no children, the app shows Products, Vendors and Purchases. The endpoints below are fixed (they do not come from the menu `endpoint`).
The bottom-bar **scanner button** is shown only when the menu contains the Inventory item.

---

## 2. Products

### 2.1 `GET /inventory/products`  : list
List response (0.1). Row (`items[]`):
```json
{
  "id": 1, "code": "PRD-0001", "name": "Syringe", "image_url": "https://.../1.jpg",
  "hsn": "254645", "vendor": "Madurai Traders", "vendor_id": 1, "type": "Medical",
  "purchase_price": 120, "margin_pct": 5, "selling_price": 126, "gst_rate": 18,
  "gst_amount": 22.68, "total_amount": 148.68, "status": "active",
  "actions": ["edit", "delete"]
}
```
- `actions` decides the Edit / Delete buttons of that card (missing = both shown).
- Money is calculated by the server: `selling_price = purchase_price + margin_pct %`, then discount, then GST on the discounted price (same rule as the form preview in 2.2).
- Suggested stats: `total`, `active`, `inactive`, `vendors`. Suggested filters: `vendor` (options = vendors), `status` (`active` / `inactive`).

### 2.2 `GET /inventory/products/form`  (add)  |  `GET /inventory/products/form?id={id}`  (edit)
`data`:
```json
{
  "lookups": {
    "vendors":  [ { "value": "1", "label": "Madurai Traders" } ],
    "types":    [ { "value": "1", "label": "Medical" } ],
    "statuses": [ { "value": "active", "label": "Active" }, { "value": "inactive", "label": "Inactive" } ],
    "default_gst_rate": 18
  },
  "values": null
}
```
For edit `values` holds the saved record:
```json
{ "name": "Syringe", "hsn": "254645", "vendor_id": 1, "type_id": 1, "description": "5 ml",
  "purchase_price": 120, "margin": 5, "discount": 0, "gst_rate": 18, "status": "active", "image_url": "https://.../1.jpg" }
```
The form shows a live price preview: `selling = purchase_price x (1 + margin/100)`, `discount_amount = selling x discount/100`, `gst = (selling - discount_amount) x gst_rate/100`, `total = selling - discount_amount + gst`. Use the same formula when you save.

### 2.3 `POST /inventory/products`  : create        |  `PUT /inventory/products/{id}`  : update
Body:
```json
{ "name": "Syringe", "hsn": "254645", "vendor_id": "1", "type_id": "1", "description": null,
  "purchase_price": 120, "margin": 5, "discount": 0, "gst_rate": 18, "status": "active" }
```
Required: `name`, `vendor_id`, `type_id`, `purchase_price` (> 0). Response: `data.item` = the product row (2.1). The server creates `code` (`PRD-0001` ...). Product codes must be unique because the **barcode scanner matches the scanned text against `code`**.

### 2.4 `POST /inventory/products/{id}/image`  : multipart
Field `file` (jpeg). Response: `data.image_url`. The app calls it after 2.3 when a photo was picked.

### 2.5 `DELETE /inventory/products/{id}`
Respond `422` with a clear `message` if the product is used in a purchase order.

---

## 3. Vendors

### 3.1 `GET /inventory/vendors`  : list
List response (0.1). Row:
```json
{ "id": 1, "code": "VND-0001", "name": "Madurai Traders", "phone": "9876543210", "email": "sales@maduraitraders.in",
  "gst": "33ABCDE1234F1Z5", "address": "12, Main Road, Madurai", "status": "active", "actions": ["edit", "delete"] }
```
Suggested stats: `total`, `active`, `inactive`. Suggested filter: `status`.

### 3.2 `GET /inventory/vendors/form`  |  `GET /inventory/vendors/form?id={id}`
```json
{ "lookups": { "statuses": [ { "value": "active", "label": "Active" }, { "value": "inactive", "label": "Inactive" } ] },
  "values": null }
```
Edit: `values` = `{ "name", "gst", "phone", "email", "status", "address" }`.

### 3.3 `POST /inventory/vendors`  |  `PUT /inventory/vendors/{id}`
Body: `{ "name": "...", "gst": "33ABCDE1234F1Z5", "phone": "9876543210", "email": "a@b.in", "status": "active", "address": "..." }`
Validate: `name` required; `gst` 15 characters in the GSTIN pattern (`^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$`, upper case); `phone` 10 digits. Response `data.item` = vendor row.

### 3.4 `DELETE /inventory/vendors/{id}`
`422` with a message when the vendor has products or purchase orders.

---

## 4. Purchase Management: tabs and lists

### 4.1 `GET /inventory/purchase/tabs`
`data`:
```json
{ "tabs": [
  { "key": "requests", "label": "Purchase Requests", "icon": "receipt",  "badge": 1, "noun": "request", "search_placeholder": "Search by request no, vendor or requester",
    "views": [], "action": { "label": "Create Purchase Request", "short_label": "New Request", "route": "PurchaseRequestForm" } },
  { "key": "orders",   "label": "Purchase Orders",   "icon": "idCard",   "badge": 2, "noun": "order",   "search_placeholder": "Search by PO no, invoice no or vendor", "views": [], "action": null },
  { "key": "inward",   "label": "Purchase Inward",   "icon": "box",      "badge": 0, "noun": "receipt", "search_placeholder": "Search by GRN, PO, batch or vendor",
    "views": [ { "key": "grn", "label": "GRN" }, { "key": "batch", "label": "Batch-wise" } ], "action": null },
  { "key": "returns",  "label": "Purchase Return",   "icon": "refresh",  "badge": 0, "noun": "return",  "search_placeholder": "Search by return no, GRN, PO, batch or vendor", "views": [], "action": null },
  { "key": "stock",    "label": "Stock & Transfer",  "icon": "building", "badge": 3, "noun": "record",  "search_placeholder": "Search by product, code, batch or store",
    "views": [ { "key": "stock", "label": "Stock" }, { "key": "transfers", "label": "Transfers" } ],
    "action": { "label": "Transfer Stock", "short_label": "Transfer", "route": "StockTransferForm" } }
] }
```
| Field | Meaning |
|---|---|
| `key` | The tab id used in every other URL. The app relies on these five exact keys: `requests`, `orders`, `inward`, `returns`, `stock`. Tabs can be left out per role. Order = order on screen. |
| `badge` | Red number on the tab (e.g. orders awaiting delivery). `0` = hidden. |
| `noun` | Singular word for "3 orders". |
| `views` | A switch inside the tab. The first one is the default. Sent back as `?view=`. |
| `action` | The button in the **screen header** while this tab is open (`null` = none). `route` is an app screen: `PurchaseRequestForm` or `StockTransferForm`. `short_label` is shown on the button, `label` is the accessibility text. |

### 4.2 `GET /inventory/purchase/{tab}`  : list of a tab
Query: `view`, `search`, `page`, `per_page`, filters. Response: list envelope (0.1) with these **row** objects:
```json
{
  "id": "PR-2026-0004",
  "title": "PR-2026-0004",
  "subtitle": "Chennai · Madurai Traders",
  "status": { "label": "Pending", "tone": "orange" },
  "chip":   { "label": "High", "tone": "orange" },
  "facts": [ { "label": "Items", "value": "1" }, { "label": "Est. amount", "value": "₹283.20" } ],
  "actions": [ { "key": "view", "label": "View", "tone": "blue", "icon": "eye" } ]
}
```
`id` is what the app puts in later URLs (use the document number or the database id, but keep it stable). `status` and `chip` are optional. `facts` are label/value pairs drawn as a 2-column grid (send 4 to 6). `actions` as in 0.2.

What each tab shows (suggested; the app draws whatever you send):

| Tab / view | `title` | `subtitle` | `status` values | `chip` | `facts` | Stats (tiles) | Filters |
|---|---|---|---|---|---|---|---|
| `requests` | PR no | `Branch · Vendor` | Pending (orange) / Approved (green) / Rejected (red) | Priority | Items, Est. amount, Requested by, Requested on | `total`, `pending`, `approved`, `rejected` | `status`, `branch` |
| `orders` | PO no | `Invoice no · Branch` | Ordered (blue) / Partially received (orange) / Received (green) / Cancelled (red) | - | Vendor, PO date, Amount, `Ordered / Received / Pending` | `total`, `open` (awaiting delivery), `partial`, `value` | `status`, `branch` |
| `inward` / `grn` | GRN no | `PO no · Vendor` | Full (green) / Partial (orange) | - | Received into, Bill no, Batches, Received / Damaged, Bill amount, Date | `total`, `batches`, `partial`, `value` | `receipt`, `store` |
| `inward` / `batch` | Product | `GRN no · Batch no` | Accepted (green) | - | MFG / Expiry, Request / Received, Damaged / Free, Value, Store | `total`, `value` | `receipt`, `store` |
| `returns` | Return no | `GRN no · Vendor` | e.g. Debit note raised (orange) | Reason | Returned from, Product · Batch, Qty, Value, Debit note, Date | `total`, `units`, `value`, `notes` | `status`, `vendor`, `store` |
| `stock` / `stock` | Product | `Store · Code` | In stock (green) / Low stock (red, quantity < 10) | - | Batch no, Expiry, Batch qty, Store total, Stock value | `central`, `branch`, `low`, `transit` | `status`, `store` |
| `stock` / `transfers` | ST no | `From → To` | In transit (orange) / Received (green) | Type | Products · Batches, Sent / Accepted, Rejected / In transit, Date | `total`, `transit` | `status`, `store` |

Which buttons each row gets:

| Tab | Buttons |
|---|---|
| `requests` | `view` always. For roles allowed to decide a **Pending** request add `approve` (`screen: "PurchaseApproval"`) and `reject` (with `confirm`, `reason: "required"`). |
| `orders` | `view`. While goods are pending (status Ordered / Partially received) add `inward`. While nothing is received and the status is Ordered add `cancel` (with `confirm`, `reason: "required"`). |
| others | none yet (cards are not tappable). |

---

## 5. New purchase request

### 5.1 `GET /inventory/purchase/requests/form`
`data`:
```json
{
  "lookups": {
    "branches":   [ { "value": "1", "label": "Bengaluru" } ],
    "priorities": [ { "value": "normal", "label": "Normal" }, { "value": "high", "label": "High" }, { "value": "urgent", "label": "Urgent" } ],
    "products":   [ { "value": "1", "label": "PRD-0001 - Syringe", "code": "PRD-0001", "hsn": "254645", "unit_price": 120, "gst_rate": 18, "vendor": "Madurai Traders" } ]
  },
  "values": { "branch_id": "1", "po_date": "2026-12-19", "priority": null, "notes": null, "items": [ { "product_id": null, "qty": 1 } ] }
}
```
- `branches`: only the branches the user may raise a request for. `values.branch_id` = the user's own branch.
- `products[].code` is matched by the **Scan** mode of the form (scanned text = product code).
- `unit_price` / `gst_rate` feed the live "Estimated total" on the form; the server recalculates on save.

### 5.2 `POST /inventory/purchase/requests`
```json
{ "branch_id": "1", "po_date": "2026-12-29", "priority": "urgent", "notes": "Stock is low", "items": [ { "product_id": "1", "qty": 2 } ] }
```
Rules: `branch_id`, `po_date`, `priority`, at least one item with `qty >= 1`; no product twice. Creates the request as **Pending**, numbers it (`PR-2026-0005`) and **notifies the head office**. Response `data.item` = the list row (4.2).

---

## 6. Errors and roles (all endpoints)

- Not logged in: `401`. Role not allowed: `403` with a readable `message`. Record not found: `404`. Business rule broken (already decided, not enough stock ...): `422` with a readable `message`.
- The app shows `message` in an alert, so write it for the user ("Goods were already received against this PO.").
- Permissions decide what is sent: hide a list tab, a button (`actions`), `capabilities.create` or `tabs[].action` for roles that may not use it, and still enforce it on every write.

---

## 7. `GET /inventory/purchase/{tab}/{id}`  : view one record

Used for `requests` and `orders` (the `view` button). `data`:
```json
{
  "kind": "Purchase Order",
  "number": "PO-2026-0003",
  "subtitle": "Madurai Traders • Bengaluru • invoice INV-2026-0003",
  "status": { "label": "Ordered", "tone": "blue" },
  "total_label": "Order total",
  "total_value": "₹147.50",
  "journey": [
    { "key": "request", "label": "Request",       "ref": "PR-2026-0003", "state": "done" },
    { "key": "order",   "label": "Purchase Order", "ref": "PO-2026-0003", "state": "current" },
    { "key": "inward",  "label": "Inward (GRN)",   "ref": "",             "state": "todo" },
    { "key": "return",  "label": "Return",         "ref": "",             "state": "todo" }
  ],
  "info": [
    { "label": "Vendor", "value": "Madurai Traders" },
    { "label": "Ordered / Received / Pending", "value": "1 / 0 / 1", "tone": "orange" }
  ],
  "items_label": "Products",
  "items": [
    { "name": "Syringe", "code": "PRD-0001", "amount": "₹147.50",
      "facts": [ { "label": "Batch", "value": "B-2026-0003-01" }, { "label": "Ordered", "value": "1" }, { "label": "Unit price", "value": "₹125.00" }, { "label": "GST", "value": "18%" } ] }
  ],
  "totals": [ { "label": "Sub total", "value": "₹125.00" }, { "label": "GST", "value": "₹22.50" }, { "label": "Total", "value": "₹147.50", "grand": true } ]
}
```
- `journey`: always 4 steps. `state`: `done` (check mark), `current` ("You are here"), `todo` ("Not yet"). `ref` = number of the linked record, empty when it does not exist. The "Step N of 4" tag counts the `current` step.
- `info[]`: tiles (`tone` optional colours the value).
- `items[].facts`: small label/value cells, any number.
- `totals[]`: the entry with `grand: true` is drawn as the big blue bar.
- `404` when the id is not found.

---

## 8. Row buttons that change a record: `POST /inventory/purchase/{tab}/{id}/{key}`

Used for every row action that has no `screen` (and is not `view` / `inward`). Body: `{}` or `{ "reason": "text" }` (sent when the dialog had a text box). Response: `{ success: true }`; the list reloads.

| Call | Meaning |
|---|---|
| `POST /inventory/purchase/orders/{id}/cancel` | Cancel a PO. Allowed only when nothing was received. Needs `reason`. Status becomes **Cancelled**. |
| `POST /inventory/purchase/requests/{id}/reject` | Reject a Pending request. Needs `reason`. Status becomes **Rejected**; tell the requester. |

Errors (`422` / `403`) are shown to the user as the alert text (e.g. "Goods were already received against this PO."). Check the user's role on every call: the buttons are only a convenience.

---

## 9. Approve a purchase request

Opened by the `approve` action (`screen: "PurchaseApproval"`). Only a request whose `status.label` is exactly **`Pending`** can be decided; any other status shows the screen read-only.

### 9.1 `GET /inventory/purchase/requests/{id}/approval`
```json
{
  "no": "PR-2026-0005",
  "status": { "label": "Pending", "tone": "orange" },
  "subtitle": "Choose the vendor (least quote first) and approve",
  "info": [ { "label": "Branch", "value": "Chennai" }, { "label": "Requested by", "value": "Thirumurugan" },
            { "label": "Requested on", "value": "19 Dec 2026" }, { "label": "PO date", "value": "29 Dec 2026" } ],
  "items": [
    { "id": "11", "name": "Disposable Syringe 5ml (box of 10)", "code": "PRD-0002", "hsn": "3434",
      "central": 0, "branch": 0, "qty": 1, "gst_rate": 18, "request_price": 150, "last_quote": 200,
      "quotes": [ { "vendor_id": "2", "vendor": "Renew+ Medicals Care", "price": 200 },
                  { "vendor_id": "1", "vendor": "Madurai Traders",      "price": 240 } ] }
  ]
}
```
- `quotes` **must be sorted by `price` ascending**: the first one is shown as "★ Least". The app starts every product on its cheapest quote.
- `central` / `branch`: stock in hand (red when 0). `request_price`: the price the branch assumed. `last_quote`: optional.
- The app shows the % difference between the chosen price and `request_price` (red up, green down).

### 9.2 `POST /inventory/purchase/requests/{id}/proforma`  : multipart
Fields: `item_id`, `file` (image or PDF). Response: `data.url`. The app calls it when the approver attaches a vendor's proforma to one product.

### 9.3 `POST /inventory/purchase/requests/{id}/approve`
```json
{ "items": [ { "item_id": "11", "vendor_id": "2", "unit_price": 200, "proforma_url": null } ], "remarks": null }
```
Server rules:
- The request must be Pending and the user must be allowed to decide it.
- Every item needs a `vendor_id` that is one of its quotes; use `unit_price` as the PO price (it can differ from the quote only if you allow it).
- **Raise one purchase order per distinct vendor**, status **Ordered**, and set the request to **Approved**. Number the POs (`PO-2026-0005`) and notify the requester.
- Reject (9.1 screen) uses `POST .../reject` from section 8 with `{ "reason": "..." }` (the screen demands remarks).

---

## 10. Purchase inward (receive goods against a PO)

Opened by the `inward` button of an order. Flow in the app: the list shows **all lines of the PO greyed out**; in **Manual** mode the user taps a line to select it and edits it; in **Scan** mode lines cannot be tapped, scanning selects the matching line and adds 1 to Received (the line stays editable).

### 10.1 `GET /inventory/purchase/orders/{id}/inward-form`
```json
{
  "header": { "po_no": "PO-2026-0004", "vendor": "Madurai Traders" },
  "lookups": {
    "stores":     [ { "value": "0", "label": "Central Store" }, { "value": "1", "label": "Bengaluru" } ],
    "note_types": [ { "value": "debit", "label": "Debit Note" }, { "value": "credit", "label": "Credit Note" } ]
  },
  "lines": [
    { "id": "21", "name": "Syringe", "code": "PRD-0001", "gst_rate": 18, "unit_price": 125,
      "ordered": 3, "received": 0, "pending": 3, "in_hand": 0, "batch_no": "B-2026-0004-01" }
  ],
  "values": { "store_id": "0", "bill_ref": "", "bill_date": "2026-12-19" }
}
```
- `lines[].code` and `lines[].batch_no` are what a **scanned barcode is matched against** (case-insensitive). `batch_no` is also the suggested batch for the line.
- `pending = ordered - received`. A line with `pending = 0` stays locked.
- `in_hand`: stock of the product already in the central store.
- `lookups.stores`: stores the user may receive into. `values.store_id` = default store.
- `404` / `422` if the PO is cancelled or fully received.

### 10.2 `POST /inventory/purchase/orders/{id}/inward`
```json
{
  "store_id": "0", "bill_ref": "DSP/7781", "bill_date": "2026-12-19",
  "lines": [ { "line_id": "21", "batch_no": "B-2026-0004-01", "mfg": "2026-10-01", "expiry": "2028-10-01", "received": 2, "damaged": 0, "free": 0 } ],
  "freight": 0, "other_charges": 0, "cash_discount": 0, "round_off": 0,
  "remarks": null,
  "note": { "type": "debit", "reason": "1 bottle damaged in transit" }
}
```
- `lines` contains **every** line of the PO; lines the user did not select arrive with `received: 0, damaged: 0, free: 0`: **ignore them**.
- `note` is `null` unless "Raise credit / debit note" was ticked (then `reason` is always filled).
- Validate: `store_id`, `bill_ref` required; `received >= 0`; `damaged <= received`; `received <= pending` of the line; `expiry` after `mfg` when both are sent; at least one line with `received > 0`.
- On success: create the GRN (`GRN-2026-0002`) with one batch row per received line; add stock to the store: `received - damaged + free` units per batch; update the PO: `received += received`, status **Partially received** when anything is still pending, else **Received**; create the debit / credit note when asked; alert the branch head when a product drops below 10 units.
- Items total used by the app for the bill preview: `sum((received - damaged) x unit_price x (1 + gst_rate/100))`; net bill = items total + freight + other_charges - cash_discount + round_off. Calculate the same on the server.

---

## 11. Stock transfer (Stock & Transfer tab, header button "Transfer")

### 11.1 `GET /inventory/purchase/transfers/form`
```json
{
  "lookups": {
    "stores":   [ { "value": "0", "label": "Central Store" }, { "value": "1", "label": "Bengaluru" } ],
    "products": [ { "value": "1", "label": "PRD-0001 - Syringe", "code": "PRD-0001" } ],
    "batches":  [ { "product_id": "1", "batch_no": "B-2026-0001-01", "store_id": "1", "available": 3 } ]
  },
  "values": null
}
```
- `batches` = all stock the user may move (one row per product + batch + store, `available > 0`). The app offers, for the chosen **From store**, only the products and batches found here, and caps the quantity at `available`.
- `products[].code` and `batches[].batch_no` are matched by the scanner.

### 11.2 `POST /inventory/purchase/transfers`
```json
{ "from_id": "1", "to_id": "0", "remarks": null, "items": [ { "product_id": "1", "batch_no": "B-2026-0001-01", "qty": 2 } ] }
```
Rules: `from_id != to_id`; every item `1 <= qty <= available` in that store and batch (check again on the server); at least one item. Effect: take the quantity out of the source store **now**, create the transfer (`ST-2026-0002`) with status **In transit**, notify the receiving store. The receiving store later accepts / rejects each line (outside this app flow yet); rejected units go back to the source. The list row appears in `GET /inventory/purchase/stock?view=transfers`.

---

## 12. Barcode scanner (no endpoint of its own)

The bottom-bar scanner (barcode only) keeps a list of scanned codes on the phone: scanning the same code again raises its quantity. **Inward (n)** opens Purchase Orders with the ticked codes; the user picks a PO; the inward screen (10.1) selects every line whose `code` or `batch_no` equals a scanned code and sets Received to the number of scans (capped at pending). Codes that match no line are skipped with an alert. So the only API requirement is: **put the product `code` and the batch number (`batch_no`) in the responses above, exactly as they are printed in the barcodes.**

---

## 13. Endpoint index

| # | Method | Path | Section |
|---|---|---|---|
| 1 | GET | `/inventory/products` | 2.1 |
| 2 | GET | `/inventory/products/form[?id=]` | 2.2 |
| 3 | POST | `/inventory/products` | 2.3 |
| 4 | PUT | `/inventory/products/{id}` | 2.3 |
| 5 | DELETE | `/inventory/products/{id}` | 2.5 |
| 6 | POST | `/inventory/products/{id}/image` | 2.4 |
| 7 | GET | `/inventory/vendors` | 3.1 |
| 8 | GET | `/inventory/vendors/form[?id=]` | 3.2 |
| 9 | POST | `/inventory/vendors` | 3.3 |
| 10 | PUT | `/inventory/vendors/{id}` | 3.3 |
| 11 | DELETE | `/inventory/vendors/{id}` | 3.4 |
| 12 | GET | `/inventory/purchase/tabs` | 4.1 |
| 13 | GET | `/inventory/purchase/{tab}` | 4.2 |
| 14 | GET | `/inventory/purchase/requests/form` | 5.1 |
| 15 | POST | `/inventory/purchase/requests` | 5.2 |
| 16 | GET | `/inventory/purchase/{tab}/{id}` | 7 |
| 17 | POST | `/inventory/purchase/{tab}/{id}/{key}` (cancel, reject ...) | 8 |
| 18 | GET | `/inventory/purchase/requests/{id}/approval` | 9.1 |
| 19 | POST | `/inventory/purchase/requests/{id}/proforma` | 9.2 |
| 20 | POST | `/inventory/purchase/requests/{id}/approve` | 9.3 |
| 21 | GET | `/inventory/purchase/orders/{id}/inward-form` | 10.1 |
| 22 | POST | `/inventory/purchase/orders/{id}/inward` | 10.2 |
| 23 | GET | `/inventory/purchase/transfers/form` | 11.1 |
| 24 | POST | `/inventory/purchase/transfers` | 11.2 |

Route conflicts to watch: `purchase/requests/form`, `purchase/transfers/form` and `purchase/tabs` must be registered before `purchase/{tab}` and `purchase/{tab}/{id}`; `purchase/stock?view=transfers` is the **list** of transfers (GET) while `purchase/transfers` (POST) creates one.
