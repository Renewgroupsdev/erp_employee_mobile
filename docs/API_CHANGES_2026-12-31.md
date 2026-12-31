# Employee app: API changes, 31 December 2026

Base URL: `https://crm.renewhairandskincare.com/api/employee/{role_id}/`
(`role_id` comes from the login response, e.g. `staff`, `manager`.)

## Summary

| Method and path | Used by | State | Server work |
| --- | --- | --- | --- |
| `GET hr/tasks` | Tasks & Tracking list | New, 404 | Build |
| `POST hr/tasks` | Log task | New | Build |
| `PUT hr/tasks/{id}` | Task status change | New | Build |
| `GET hr/tasks/form` | Task type options | New, 404 | Build |
| `GET hr/appraisals` | Appraisals list | Works | Confirm item fields |
| `POST hr/appraisals` | New Appraisal | Not tested | Confirm body fields |
| `GET hr/bonuses` | Bonus list | Works | Confirm item fields |
| `POST hr/bonuses` | Add Bonus | Not tested | Confirm body fields |
| `POST hr/appraisals/{id}/approve` | Approve button | Not tested | None expected |
| `POST hr/appraisals/{id}/release` | Release button | Not tested | None expected |
| `POST hr/bonuses/{id}/approve` | Approve and Release buttons | Not tested | See Bonus actions |
| `GET hr/employees` | Employee pickers, filters | Works | None |
| `GET hr/employees/{id}` | Salary in forms | Works | Add `monthly_gross` |
| `GET hr/employees/{id}/tasks` | Task performance in New Appraisal | Works | None |

The app no longer calls `GET hr/appraisals/form` or `GET hr/bonuses/form`.
The Call outcome screen change today is validation only, with no API change.

## Response format

Keys are `snake_case`. Dates are `YYYY-MM-DD`.

```json
{
  "success": true,
  "data": { "items": [] },
  "meta": { "pagination": { "page": 1, "per_page": 100, "total": 0 } }
}
```

A single record is returned as `data.item`.

## Tasks

### GET hr/tasks

| Query | Value |
| --- | --- |
| `month` | `YYYY-MM`. Not sent for "All months". |
| `per_page` | `100` |

Item fields:

| Field | Type | Notes |
| --- | --- | --- |
| `id` | string | |
| `employee_id` | string | |
| `employee_name` | string | |
| `designation` | string | |
| `branch` | string | Used by the branch filter |
| `department` | string | |
| `task_type` | string | |
| `title` | string | |
| `status` | string | `Not started`, `In progress`, `Completed`, `Blocked` |
| `planned_start` | date | Optional |
| `due_date` | date | Overdue is calculated by the app |
| `completed_on` | date | Optional |
| `result_status` | string | `Pending`, `Achieved`, `Not achieved` |
| `result_metric` | string | Optional |
| `notes` | string | Optional |

While this returns 404, the app shows an empty list.

### POST hr/tasks

Empty optional fields are not sent.

```json
{
  "employee_id": "1",
  "branch": "Branch name",
  "task_type": "On-page SEO",
  "status": "Not started",
  "title": "What needs to be done",
  "planned_start": "2026-12-31",
  "due_date": "2027-01-03",
  "completed_on": "2027-01-02",
  "result_status": "Pending",
  "result_metric": "240 visits, 12 leads",
  "notes": "Blockers, links, next steps"
}
```

Required: `employee_id`, `title`, `due_date`. `branch` is the branch name. Department is not sent.

### PUT hr/tasks/{id}

```json
{ "status": "Completed" }
```

### GET hr/tasks/form

The app reads only the `task_type` options. Without them the user types the task type.

```json
{
  "success": true,
  "data": {
    "fields": [
      { "key": "task_type", "label": "Task type", "type": "select",
        "options": [ { "value": "On-page SEO", "label": "On-page SEO" } ] }
    ]
  }
}
```

## Appraisals

### GET hr/appraisals

Query: `per_page=100`. Search and filters run in the app.

Item fields: `id`, `employee_id`, `cycle`, `rating` (1 to 5), `kpi`, `increment_pct`, `effective`, `status`, `created_at`.

`status`: `Submitted`, `Approved`, `Released`, `Rejected`.

A record is shown only if its `employee_id` is in `GET hr/employees`.

### POST hr/appraisals

```json
{
  "employee_id": "1",
  "cycle": "FY 2025-26",
  "rating": 3,
  "kpi": 75,
  "increment_pct": 6,
  "effective": "2026-04-01",
  "strengths": "",
  "improvements": ""
}
```

Star rating sets the suggested increment (the user can change it): 1 = 0, 2 = 3, 3 = 6, 4 = 10, 5 = 15.
The values for 1, 2 and 4 stars are assumptions to confirm.

If "Add bonus with this appraisal" is ticked, the app then sends `POST hr/bonuses`.

## Bonus

### GET hr/bonuses

Query: `per_page=100`.

Item fields: `id`, `employee_id`, `type`, `reason`, `pay_month`, `amount`, `status`, `created_at`.

### POST hr/bonuses

```json
{
  "employee_id": "1",
  "type": "Performance",
  "amount": 5000,
  "pay_month": "2026-12",
  "reason": "Performance bonus"
}
```

`type`: `Performance`, `Festival`, `Retention`, `Referral`, `Joining`.

### Bonus actions

The app has only `POST hr/bonuses/{id}/approve`, and calls it for both Approve (`Submitted`) and Release (`Approved`).
The server must move the record to the next status on each call, or provide a separate release path.

## Employees

### GET hr/employees

Query: `per_page=100`. Fields used: `id`, `code`, `name`, `designation`, `department`, `branch`.

If only one employee is returned, the forms select and lock that employee.

### GET hr/employees/{id}

Please add `monthly_gross` (number):

```json
{ "success": true, "data": { "item": { "id": "1", "monthly_gross": 20000 } } }
```

Without it, current gross, revised gross, hike and bonus quick picks cannot be shown.

### GET hr/employees/{id}/tasks

Fields used: `due`, `status`. Only `Completed` counts as done.

Note: this path returns tasks today, while `GET hr/tasks` returns 404.

## Questions for the server team

1. Are the `POST` body field names and the `pay_month` format correct?
2. How should a bonus be released?
3. Can `monthly_gross` be returned for every role that opens these forms?
4. Which increment applies to 1, 2 and 4 stars?
