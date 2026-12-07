/**
 * SINGLE SOURCE OF TRUTH for the API contract.
 * `node tools/api-docs/generate.js` turns this file into everything in /docs.
 *
 * - Entities are written in camelCase (exactly like the app models). The docs and the
 *   examples show them in snake_case (what the server sends); src/core/api/caseMap.ts converts back.
 * - Roles are the 5 role groups in src/features/dashboard/model/roles.ts.
 * - Role -> module access comes from src/features/modules/model/modules.ts and
 *   dashboard/configs/mainDashboard.ts. Record scope ("branch", "own") is the PROPOSED rule the
 *   backend must enforce (marked as such in the docs).
 */

const BASE_URL = 'https://crm.renewhairandskincare.com/api/employee/';

const ROLES = {
  admin: { label: 'Admin', matches: 'role text contains admin / owner / director / ceo / founder / super', scope: 'Whole company (all branches and franchises)' },
  manager: { label: 'Branch Manager', matches: 'role text contains manager / branch head / head', scope: 'Own branch only' },
  hr: { label: 'HR', matches: 'role text contains "hr" / human resource', scope: 'All employees (HR data), no sales data' },
  telecaller: { label: 'Telecaller', matches: 'role text contains tele', scope: 'Own assigned leads, follow-ups and calls' },
  staff: { label: 'Staff', matches: 'any other role (doctor, receptionist, ...)', scope: 'Own record + own branch appointments and customers' },
};
const ALL = Object.keys(ROLES);

/* ------------------------------------------------------------------ */
/*  ENTITIES (fields: 'name type[!] description'  ! = required on create) */
/* ------------------------------------------------------------------ */
const ENTITIES = {
  Lead: {
    fields: [
      'id string Lead id',
      'name string! Full name',
      'phone string! 10 digit mobile',
      'pincode string 6 digit pincode',
      'source string! Lead source (see /leads/options)',
      'gender "male"|"female"|"other" Gender',
      'serviceCategory string! Service the lead asked for',
      'serviceRequest string Free text request',
      'status "new"|"contacted"|"followUp"|"converted"|"lost"! Lead status',
      'belongsTo "branch"|"franchise"! Owner type',
      'branch string Branch name',
      'telecaller string Assigned telecaller (name)',
      'address string Address',
      'reason string Reason / note',
      'createdAt datetime Created time (server)',
      'nextFollowUp datetime Next follow-up time',
      'contacted boolean true once somebody called the lead',
    ],
    example: { id: '21', name: 'Meena Devi', phone: '9876501234', pincode: '625001', source: 'Instagram', gender: 'female', serviceCategory: 'Hair treatment', serviceRequest: 'Hair fall consultation', status: 'followUp', belongsTo: 'branch', branch: 'Renew Madurai', telecaller: 'Sathya', address: 'KK Nagar, Madurai', reason: 'Wants evening slot', createdAt: '2026-12-05T10:15:00+05:30', nextFollowUp: '2026-12-08T11:00:00+05:30', contacted: true },
    create: { name: 'Meena Devi', phone: '9876501234', pincode: '625001', source: 'Instagram', gender: 'female', serviceCategory: 'Hair treatment', status: 'new', belongsTo: 'branch', branch: 'Renew Madurai', telecaller: 'Sathya', address: 'KK Nagar, Madurai', reason: '' },
    update: { status: 'converted', reason: 'Booked consultation' },
  },
  FollowUp: {
    fields: [
      'id string Follow-up id',
      'leadId string Lead this follow-up belongs to',
      'name string Lead name',
      'phone string Lead phone',
      'source string Lead source',
      'serviceCategory string Service',
      'branch string Branch',
      'telecaller string Telecaller',
      'type "call"|"visit"|"whatsapp"! Follow-up type',
      'state "pending"|"completed"|"appointment" State',
      'count number Follow-ups already done for this lead',
      'date datetime Planned follow-up time',
      'leadStatus string (detail only) Lead status text',
      'notes CallNote[] (detail only) Call notes {id, author, at, text}',
    ],
    example: { id: 'f-77', leadId: '21', name: 'Meena Devi', phone: '9876501234', source: 'Instagram', serviceCategory: 'Hair treatment', branch: 'Renew Madurai', telecaller: 'Sathya', type: 'call', state: 'pending', count: 2, date: '2026-12-08T11:00:00+05:30' },
    detail: { leadStatus: 'Contacted', gender: 'female', serviceRequest: 'Hair fall consultation', notes: [{ id: 'n-1', author: 'Sathya', at: '2026-12-06T12:10:00+05:30', text: 'Asked to call back after 11 AM' }] },
    create: { type: 'call', date: '2026-12-09T11:00:00+05:30', note: 'Call back about slot' },
    update: { state: 'completed', note: 'Booked appointment' },
  },
  Appointment: {
    fields: [
      'id string Appointment id',
      'name string! Customer name',
      'phone string! Mobile',
      'email string Email',
      'gender "male"|"female"|"other" Gender',
      'age string Age',
      'address string Address',
      'pincode string Pincode',
      'source string Lead source',
      'date date! YYYY-MM-DD',
      'time string! 24h HH:mm',
      'branch string! Branch',
      'doctor string! Doctor name',
      'notes string Notes',
      'treatment string Visit purpose',
      'amount number Bill amount (rupees, after consultation)',
      'payment "pending"|"paid" Payment state',
      'status "scheduled"|"consultation"|"awaitingTerms"|"converted"|"cancelled" Status',
    ],
    example: { id: 'ap-31', name: 'Karthik Raj', phone: '9765432109', email: 'karthik@example.com', gender: 'male', age: '29', address: 'Anna Nagar, Chennai', pincode: '600040', source: 'Walk-in', date: '2026-12-08', time: '11:30', branch: 'Chennai Renew +', doctor: 'Dr. Raja', notes: '', treatment: 'Hair consultation', amount: 1500, payment: 'pending', status: 'scheduled' },
    create: { name: 'Karthik Raj', phone: '9765432109', date: '2026-12-08', time: '11:30', branch: 'Chennai Renew +', doctor: 'Dr. Raja', treatment: 'Hair consultation' },
    update: { status: 'consultation' },
  },
  Customer: {
    fields: [
      'id string Customer id',
      'name string Name',
      'phone string Mobile',
      'email string Email',
      'gender "male"|"female"|"other" Gender',
      'age number Age',
      'address string Address',
      'pincode string Pincode',
      'branch string Branch',
      'segment "new"|"regular"|"vip" Segment',
      'preferredService string Preferred service',
      'joined date Joined (YYYY-MM-DD)',
      'visits number Visit count',
      'lastVisit date Last visit',
      'totalAmount number Total billed (rupees)',
      'balanceAmount number Balance due (rupees)',
      'status "active"|"inactive" Status',
      'treatment CurrentTreatment {name, paid, total, sittings[{no,date,time,status,doctor}]}',
    ],
    example: { id: 'c-12', name: 'Kowsika', phone: '7010247721', email: 'kowsika@example.com', gender: 'female', age: 31, address: 'RS Puram, Coimbatore', pincode: '641002', branch: 'Madurai Renew +', segment: 'regular', preferredService: 'Hair treatment', joined: '2026-10-02', visits: 6, lastVisit: '2026-12-04', totalAmount: 24000, balanceAmount: 6000, status: 'active', treatment: { name: 'PRP Hair Therapy', paid: 18000, total: 24000, sittings: [{ no: 1, date: '2026-11-20', time: '11:00 AM', status: 'completed', doctor: 'Dr. Raja' }, { no: 2, date: '2026-12-11', time: '11:00 AM', status: 'upcoming' }] } },
    create: { customerId: 'c-12', treatment: 'PRP Hair Therapy', sittings: 4, amount: 24000, paid: 6000 },
    update: {},
  },
  Employee: {
    fields: [
      'id string Employee id',
      'code string Employee code (RNG-EMP-xxxx)',
      'name string Full name',
      'designation string Designation',
      'department string Department',
      'branch string Branch',
      'mobile string Mobile',
      'joined date Joining date',
      'monthlyGross number Monthly gross (rupees) - admin/hr only',
      'annualCtc number Annual CTC (rupees) - admin/hr only',
      'status "Active"|"Onboarding"|"On Notice" Status',
    ],
    example: { id: '2', code: 'RNG-EMP-1008', name: 'Raja sathyavan.S', designation: 'Doctor', department: 'Operations', branch: 'Renew Madurai', mobile: '8526707525', joined: '2026-12-01', monthlyGross: 18000, annualCtc: 235980, status: 'Onboarding' },
    create: {}, update: {},
  },
  EmployeeProfile: {
    fields: ['gender string', 'dob date', 'bloodGroup string', 'secondaryMobile string', 'email string', 'emergency string', 'address string', 'employmentType string', 'reportingTo string', 'referral {source, referredBy, referrerMobile}', 'statutory {pan, aadhaar(masked), uan, bank, accountNo(masked), ifsc}', 'kyc [{name,size}]', 'salary SalaryLine[] {label, monthly, kind}'],
    example: { gender: 'Male', dob: '1996-04-12', bloodGroup: 'B+', secondaryMobile: '9000011111', email: 'raja@renew.com', emergency: 'Mother - 9000022222', address: 'Madurai', employmentType: 'Full time', reportingTo: 'Thirumurugan', referral: { source: 'Employee', referredBy: 'Varnalakshmi', referrerMobile: '8656565656' }, statutory: { pan: 'ABCDE****F', aadhaar: 'XXXX XXXX 4321', uan: '1012345678', bank: 'HDFC Bank', accountNo: 'XXXXXX7890', ifsc: 'HDFC0001234' }, kyc: [{ name: 'Aadhaar.pdf', size: '1.2 MB' }], salary: [{ label: 'Basic', monthly: 9000, kind: 'earning' }, { label: 'HRA', monthly: 3600, kind: 'earning' }, { label: 'PF', monthly: 1080, kind: 'deduction' }] },
    create: {}, update: {},
  },
  AttendanceDay: {
    fields: ['date date', 'day string (Mon..Sun)', 'dd string day of month', 'checkIn string HH:mm', 'checkOut string HH:mm', 'hours string', 'status "Present"|"Late"|"Half Day"|"Absent"|"On Leave"', 'remarks string'],
    example: { date: '2026-12-07', day: 'Mon', dd: '07', checkIn: '09:42', checkOut: '18:10', hours: '8h 28m', status: 'Present', remarks: '' },
    create: {}, update: {},
  },
  TeamAttendance: {
    fields: ['employee Employee', 'status "Present"|"Late"|"Half Day"|"Absent"|"On Leave"', 'checkIn string', 'checkOut string', 'hours string'],
    example: { employee: { id: '2', code: 'RNG-EMP-1008', name: 'Raja sathyavan.S', designation: 'Doctor', branch: 'Renew Madurai' }, status: 'Late', checkIn: '10:12', checkOut: '-', hours: '-' },
    create: {}, update: {},
  },
  LeaveRecord: {
    fields: [
      'id string', 'reqNo string Request no (LV-2026-0008)', 'employeeId string Employee',
      'kind "Leave"|"Permission"|"Notice"! Kind', 'type string! Leave type (Casual Leave...)',
      'from date! From', 'to date! To', 'duration string Duration text (2 days)', 'reason string! Reason',
      'status "Pending"|"Approved"|"Rejected" Status',
    ],
    example: { id: 'r2', reqNo: 'LV-2026-0008', employeeId: '4', kind: 'Leave', type: 'Casual Leave', from: '2026-12-12', to: '2026-12-13', duration: '2 days', reason: 'Family function', status: 'Pending' },
    create: { kind: 'Leave', type: 'Casual Leave', from: '2026-12-12', to: '2026-12-13', reason: 'Family function' },
    update: {},
  },
  LeaveBalance: {
    fields: ['label string', 'used number', 'total number'],
    example: { label: 'Casual Leave', used: 1, total: 12 },
    create: {}, update: {},
  },
  ManpowerRequest: {
    fields: ['id string', 'reqNo string', 'designation string!', 'branch string!', 'department string!', 'positions number!', 'budgetMin number!', 'budgetMax number!', 'monthlyTotal number', 'requestedBy string', 'status "Pending"|"Approved"|"Rejected"'],
    example: { id: 'm3', reqNo: 'MR-2026-0003', designation: 'Doctor', branch: 'Chennai', department: 'Clinical', positions: 2, budgetMin: 50000, budgetMax: 60000, monthlyTotal: 120000, requestedBy: 'Sathya', status: 'Pending' },
    create: { designation: 'Doctor', branch: 'Chennai', department: 'Clinical', positions: 2, budgetMin: 50000, budgetMax: 60000 },
    update: {},
  },
  Vacancy: {
    fields: ['id string', 'title string', 'branch string', 'positions number', 'applicants number', 'posted date', 'portals string[]'],
    example: { id: 'v1', title: 'SEO Executive', branch: 'Renew Madurai', positions: 1, applicants: 1, posted: '2026-12-02', portals: ['LinkedIn', 'Naukri'] },
    create: {}, update: {},
  },
  Candidate: {
    fields: ['id string', 'name string', 'role string', 'source string', 'experience string', 'mobile string', 'stage "Applied"|"Screening"|"Interview"|"Offer"'],
    example: { id: 'c1', name: 'Divya Lakshmi', role: 'SEO Executive', source: 'LinkedIn', experience: '2 yrs', mobile: '9876543210', stage: 'Interview' },
    create: {}, update: { stage: 'Offer' },
  },
  PayrollLine: {
    fields: ['employee Employee', 'paidDays number', 'workingDays number', 'gross number', 'bonus number', 'lop number', 'deductions number', 'net number'],
    example: { employee: { id: '2', code: 'RNG-EMP-1008', name: 'Raja sathyavan.S', designation: 'Doctor', branch: 'Renew Madurai' }, paidDays: 26, workingDays: 26, gross: 18000, bonus: 0, lop: 0, deductions: 1980, net: 16020 },
    create: {}, update: {},
  },
  Payslip: {
    fields: ['id string', 'month string (Dec 2026)', 'paidDays number', 'gross number', 'deductions number', 'net number', 'status "Paid"|"Draft"'],
    example: { id: 'ps-1', month: 'Nov 2026', paidDays: 30, gross: 18000, deductions: 1980, net: 16020, status: 'Paid' },
    create: {}, update: {},
  },
  AppraisalRecord: {
    fields: ['id string', 'employeeId string', 'cycle string!', 'rating number (1-5)!', 'kpi number (0-100)!', 'incrementPct number!', 'effective date!', 'status "Submitted"|"Approved"|"Released"|"Rejected"'],
    example: { id: 'ap2', employeeId: '2', cycle: 'Annual 2026', rating: 5, kpi: 94, incrementPct: 15, effective: '2027-01-01', status: 'Approved' },
    create: { employeeId: '2', cycle: 'Annual 2026', rating: 5, kpi: 94, incrementPct: 15, effective: '2027-01-01' }, update: {},
  },
  BonusRecord: {
    fields: ['id string', 'employeeId string', 'type string!', 'reason string!', 'payMonth string (Dec 2026)!', 'amount number!', 'status "Submitted"|"Approved"|"Released"|"Rejected"'],
    example: { id: 'b1', employeeId: '1', type: 'Joining Bonus', reason: 'Welcome bonus', payMonth: 'Dec 2026', amount: 5000, status: 'Approved' },
    create: { employeeId: '1', type: 'Joining Bonus', reason: 'Welcome bonus', payMonth: 'Dec 2026', amount: 5000 }, update: {},
  },
  EmployeeTask: {
    fields: ['id string', 'title string', 'branch string', 'due date', 'status "Completed"|"In progress"|"Overdue"', 'progress number (0-100)', 'metric string'],
    example: { id: 't2', title: 'Clinic safety induction', branch: 'Renew Madurai', due: '2026-12-10', status: 'In progress', progress: 60, metric: '3 / 5 modules' },
    create: {}, update: {},
  },
  Franchise: {
    fields: ['id string', 'code string', 'name string', 'ownerCompany string', 'ownerName string', 'city string', 'state string', 'status "Active"|"Pending"|"Inactive"', 'totalSales number', 'renewShare number', 'franchiseSharePct number', 'companySharePct number', 'effectiveFrom date', 'agreementStart date', 'agreementEnd date', 'phone string', 'email string', 'gst string', 'employees number'],
    example: { id: '4', code: 'FR04', name: 'Tiruppur', ownerCompany: 'renew plus', ownerName: 'pooja', city: 'Tiruppur', state: 'Tamil Nadu', status: 'Active', totalSales: 0, renewShare: 0, franchiseSharePct: 70, companySharePct: 30, effectiveFrom: '2026-11-19', agreementStart: '2026-11-19', agreementEnd: '2029-11-18', phone: '9876500011', email: 'tiruppur@renew.com', gst: '33ABCDE1234F1Z5', employees: 0 },
    create: {}, update: {},
  },
  Branch: {
    fields: ['id string', 'code string', 'name string', 'head string', 'city string', 'state string', 'phone string', 'email string', 'address string', 'opened date', 'status "Active"|"Inactive"', 'customers number', 'employees number', 'monthlySales number (admin only)'],
    example: { id: '9', code: 'BR09', name: 'R.S puram', head: 'Renew plus', city: 'R.S Puram', state: 'Tamil Nadu', phone: '805690111', email: 'rspuram@renew.com', address: 'D.No. 36/21A, 4th Floor, Ashirwad Complex, Diwan Bahadur Rd, R.S. Puram, Coimbatore 641002', opened: '2026-11-19', status: 'Active', customers: 0, employees: 2, monthlySales: 0 },
    create: {}, update: {},
  },
  CallRecord: {
    fields: ['id string (OUT-yyyymmddhhmmss-XXXXX)', 'phone string', 'customer string', 'direction "Inbound"|"Outbound"', 'branch string', 'telecaller string', 'status "Completed"|"Missed"', 'outcome string (follow up / converted / not interested)', 'duration string (mm:ss)', 'recording boolean', 'date datetime'],
    example: { id: 'OUT-20261124130832-NJAY2', phone: '9854564558', customer: 'Mohan', direction: 'Outbound', branch: 'Renew Madurai', telecaller: 'Sathya', status: 'Completed', outcome: 'follow up', duration: '00:17', recording: true, date: '2026-11-24T13:08:32+05:30' },
    create: {}, update: {},
  },
  CallSummary: {
    fields: ['total number', 'inbound number', 'outbound number', 'answered number', 'answerRate number (%)', 'missed number', 'appointments number', 'converted number', 'followUps number', 'avgTalk string (mm:ss)'],
    example: { total: 34, inbound: 0, outbound: 34, answered: 34, answerRate: 100, missed: 1, appointments: 0, converted: 1, followUps: 26, avgTalk: '00:52' },
    create: {}, update: {},
  },
  Approval: {
    fields: ['id string', 'type "leave"|"bill"|"product"', 'title string', 'subtitle string', 'requestedBy string', 'employee {empId, branch, joined}', 'time string (relative text)', 'highlight string (amount / days / qty)', 'details [{label,value}]', 'status "pending"|"approved"|"rejected"'],
    example: { id: 'lv-8', type: 'leave', title: 'Casual Leave - 2 days', subtitle: 'Varnalakshmi - HR', requestedBy: 'Varnalakshmi', employee: { empId: 'RNG-EMP-1007', branch: 'Renew Madurai', joined: '2026-11-20' }, time: '2h ago', highlight: '2 days', details: [{ label: 'From', value: '12 Dec 2026' }, { label: 'To', value: '13 Dec 2026' }, { label: 'Reason', value: 'Family function' }], status: 'pending' },
    create: {}, update: { remarks: 'Approved for the dates asked' },
  },
  Notification: {
    fields: ['id string', 'title string', 'body string', 'time string', 'read boolean', 'approvalType "leave"|"bill"|"product" (opens Approvals tab)'],
    example: { id: 'nt-5', title: 'New leave request', body: 'Varnalakshmi applied for 2 days leave', time: '2h ago', read: false, approvalType: 'leave' },
    create: {}, update: {},
  },
  AttendanceEvent: {
    fields: ['id string', 'type "login"|"check_in"|"logout"|"auto_logout"', 'at datetime', 'latitude number', 'longitude number', 'accuracy number (meters)', 'mocked boolean (fake GPS)', 'place {name, address}'],
    example: { id: 'ev-1', type: 'check_in', at: '2026-12-07T09:41:10+05:30', latitude: 9.9252, longitude: 78.1198, accuracy: 12.5, mocked: false, place: { name: 'Renew Madurai', address: 'KK Nagar, Madurai' } },
    create: { latitude: 9.9252, longitude: 78.1198, accuracy: 12.5, mocked: false }, update: {},
  },
  Profile: {
    fields: ['id number', 'empCode string', 'name string', 'gender string', 'dob date', 'phone string', 'secondaryPhone string', 'email string', 'address string', 'bloodGroup string', 'emergencyContact string', 'profilePhoto url', 'designation string', 'department string', 'branch {id,name}', 'reportingTo string', 'joinDate date', 'employmentType string', 'isWfh 0|1', 'status string', 'roleName string', 'pan string', 'aadhaarLast4 string', 'uan string', 'bankName string', 'accountNoMasked string', 'ifsc string', 'salary {basic,hra,conveyance,special,pfPercent,esiApplicable,professionalTax}', 'monthlyGross number', 'monthlyNet number', 'annualCtc number'],
    example: { id: 1, empCode: 'RNG-EMP-1010', name: 'Thirumurugan', gender: 'Male', dob: '1994-08-21', phone: '8545454545', secondaryPhone: null, email: 'thiru@renew.com', address: 'Madurai', bloodGroup: 'O+', emergencyContact: '9000033333', profilePhoto: null, designation: 'HR', department: 'Operations', branch: { id: 1, name: 'Renew Madurai' }, reportingTo: null, joinDate: '2026-11-26', employmentType: 'Full time', isWfh: 0, status: 'Active', roleName: 'HR', pan: 'ABCDE****F', aadhaarLast4: '4321', uan: '1012345678', bankName: 'HDFC Bank', accountNoMasked: 'XXXXXX7890', ifsc: 'HDFC0001234', salary: { basic: 10000, hra: 4000, conveyance: 1600, special: 4400, pfPercent: 12, esiApplicable: false, professionalTax: 0 }, monthlyGross: 20000, monthlyNet: 18200, annualCtc: 262200 },
    create: {}, update: { phone: '8545454545', secondaryPhone: '9000011111', address: 'Madurai', bloodGroup: 'O+', emergencyContact: '9000033333' },
  },
  Dashboard: {
    fields: ['role "admin"|"manager"|"hr"|"telecaller"|"staff" Role group the server used', 'stats DashboardStats Numbers for the widgets of this role (see example)', 'pendingApprovals number Pending approvals badge', 'unreadNotifications number Bell badge'],
    example: {
      role: 'manager',
      stats: { staffTotal: 4, staffPresent: 3, staffOnLeave: 1, staffLate: 1, walkInsToday: 12, walkInsNew: 7, walkInsReturning: 5, walkInsYesterday: 9, billsGenerated: 18, billsPending: 6, billsCancelled: 1, paymentCollected: 38400, paymentCash: 12400, paymentCard: 9000, paymentUpi: 17000, paymentDue: 9600, billsAmount: 48000, leadsNew: 14, leadsConvertedPercent: 21, appointmentsTotal: 22, appointmentsToday: 9, stockValue: 182000, leadSources: [{ name: 'Instagram', count: 46 }, { name: 'Facebook', count: 31 }], revenue: { series: [{ label: 'Jul', income: 310000, expense: 220000 }, { label: 'Aug', income: 345000, expense: 236000 }] } },
      pendingApprovals: 3,
      unreadNotifications: 2,
    },
    create: {}, update: {},
  },
};

/* ------------------------------------------------------------------ */
/*  ENDPOINTS                                                           */
/*  roles: { role: scope }   scope: all | branch | own | assigned | hr   */
/* ------------------------------------------------------------------ */
/** What login / bootstrap send so the app shows the right things for ANY role (no role name needed) */
const ACCESS_EXAMPLE = {
  permissions: ['dashboard.view', 'profile.view', 'hr.employees.list', 'hr.leave.approve', 'approvals.approve.leave', 'notifications.list'],
  menu: [
    { key: 'hrManagement', label: 'HR Management', icon: 'idCard', route: 'HRManagement', permission: 'hr.employees.list' },
    { key: 'reports', label: 'Reports', icon: 'chart', endpoint: 'reports', permission: 'reports.view', children: [{ key: 'salesReport', label: 'Sales report', icon: 'chart', endpoint: 'reports/sales' }] },
  ],
  dashboard: { widgets: [
    { key: 'approvals', type: 'APPROVAL_HUB', placement: 'scroll', permission: 'approvals.approve' },
    { key: 'kpis', type: 'KPI_STRIP', placement: 'scroll', settings: { title: 'HR numbers', subtitle: 'People and hiring', items: [{ key: 'staff', label: 'Staff', value: '24', caption: 'Active', tint: 'blue', icon: 'users', route: 'HRManagement' }] } },
    { key: 'team', type: 'TEAM_ATTENDANCE', placement: 'scroll', permission: 'hr.employees.list' },
  ] },
  quick_actions: [{ key: 'hr', label: 'HR desk', icon: 'idCard', tint: 'purple', route: 'HRManagement', permission: 'hr.employees.list' }, { key: 'attendance', label: 'Attendance', icon: 'attendance', tab: 'attendance' }],
  nav: { tabs: [{ key: 'home', label: 'Home', icon: 'home' }, { key: 'attendance', label: 'Attendance', icon: 'attendance' }, { key: 'profile', label: 'Profile', icon: 'user' }], quick_button: true },
};

const L = (extra = {}) => ({ page: 'number (default 1)', per_page: 'number (default 20, max 100)', search: 'string', sort: 'string (field name, e.g. created_at)', order: 'asc|desc (default desc)', ...extra });
const ID = (what) => ({ id: `${what} id` });

const ENDPOINTS = [
  /* ---------- Auth ---------- */
  { module: 'Auth', screens: ['Login'], name: 'Login', method: 'POST', path: 'auth/login', noPrefix: true, perm: null, public: true, roles: {}, entity: null,
    body: { emp_code: 'string!  employee code', password: 'string!', device_name: 'string!', device_type: 'string! android|ios', latitude: 'number!', longitude: 'number!', server: 'string!' },
    bodyExample: { emp_code: 'RNG-EMP-1010', password: '********', device_name: 'Realme 9', device_type: 'android', latitude: 9.9252, longitude: 78.1198, server: 'mobile' },
    response: { token: 'eyJhbGciOi...', refresh_token: 'def50200...', role_id: 8, role_name: 'HR', role_key: 'hr', roles: [{ id: 8, role_name: 'HR' }], user: { id: 1, emp_code: 'RNG-EMP-1010', name: 'Thirumurugan', role_name: 'HR', branch: { id: 1, name: 'Renew Madurai' }, join_date: '2026-11-26' }, ...ACCESS_EXAMPLE },
    note: 'Role names do not matter to the app. It shows exactly what this response says: `permissions` (strings, `*` and `group.*` allowed), `menu` (drawer items), `dashboard.widgets` and `quick_actions`. A new role needs no app update. The app stores token + role_id and sends them as `Authorization: Bearer <token>` and `X-Role-Id: <role_id>` on every other call.' },
  { module: 'Auth', screens: ['Side menu - Logout'], name: 'Logout', method: 'POST', path: 'auth/logout', noPrefix: true, perm: 'auth.logout', roles: ALL.reduce((o, r) => ({ ...o, [r]: 'own' }), {}), entity: null, response: null },

  { module: 'Auth', screens: ['Splash'], name: 'Bootstrap (restore session)', method: 'GET', path: 'auth/bootstrap', noPrefix: true, perm: 'auth.bootstrap', roles: ALL.reduce((o, r) => ({ ...o, [r]: 'own' }), {}), entity: null,
    response: { user: { id: 1, emp_code: 'RNG-EMP-1010', name: 'Thirumurugan', role_name: 'HR', branch: { id: 1, name: 'Renew Madurai' } }, ...ACCESS_EXAMPLE },
    note: 'Called at app start with the saved token + X-Role-Id. Same `user`, `permissions`, `menu`, `nav` objects as login, so the drawer and tabs always match the role. The app applies it silently at start (fresh permissions, menu, widgets and tabs) and keeps the saved copy if the call fails. `nav.tabs` may be plain keys (`["home","profile"]`) or objects `{key, screen, label, icon, permission}`; tabs the user lacks `permission` for, or whose `screen` the app does not have, are skipped (max 5). If the response has no `nav`, the app default tabs are used. 401 = expired token, the app goes to Login.' },
  { module: 'Auth', screens: ['Any (silent)'], name: 'Refresh token', method: 'POST', path: 'auth/refresh', noPrefix: true, perm: null, public: true, roles: {}, entity: null,
    body: { refresh_token: 'string!' }, bodyExample: { refresh_token: 'def50200...' }, response: { token: 'eyJhbGciOi...', refresh_token: 'def50200...' } },

  /* ---------- Profile ---------- */
  { module: 'Profile', screens: ['Profile'], name: 'Get my profile', method: 'GET', path: 'profile', perm: 'profile.view', roles: all('own'), entity: 'Profile', kind: 'view' },
  { module: 'Profile', screens: ['Profile'], name: 'Update my profile', method: 'PUT', path: 'profile', perm: 'profile.update', roles: all('own'), entity: 'Profile', kind: 'update', editable: ['phone', 'secondary_phone', 'address', 'blood_group', 'emergency_contact'] },

  /* ---------- Dashboard ---------- */
  { module: 'Dashboard', screens: ['Dashboard (all widgets)'], name: 'Get dashboard', method: 'GET', path: 'dashboard', perm: 'dashboard.view', roles: { admin: 'all', manager: 'branch', hr: 'hr', telecaller: 'assigned', staff: 'own' }, entity: 'Dashboard', kind: 'view', noId: true,
    note: 'The server decides the role group from the token and returns only that role\'s numbers (admin = company-wide, manager = own branch, ...). Which widgets appear comes from `dashboard.widgets` in login/bootstrap (any role); only when the server sends none does the app use its built-in widget list for the role group. Quick actions come from `quick_actions` the same way.' },

  /* ---------- Notifications ---------- */
  { module: 'Notifications', screens: ['Notifications', 'Dashboard bell'], name: 'List notifications', method: 'GET', path: 'notifications', perm: 'notifications.list', roles: all('own'), entity: 'Notification', kind: 'list', query: L({ unread: 'boolean' }) },
  { module: 'Notifications', screens: ['Notifications'], name: 'Mark notification read', method: 'PATCH', path: 'notifications/{id}/read', perm: 'notifications.update', roles: all('own'), entity: 'Notification', kind: 'action', params: ID('Notification') },
  { module: 'Notifications', screens: ['Notifications'], name: 'Mark all read', method: 'POST', path: 'notifications/read-all', perm: 'notifications.update', roles: all('own'), entity: null, response: { updated: 4 } },

  /* ---------- Approvals ---------- */
  { module: 'Approvals', screens: ['Approvals', 'Dashboard approval hub'], name: 'List approvals', method: 'GET', path: 'approvals', perm: 'approvals.list', roles: { admin: 'all', manager: 'branch', hr: 'hr' }, entity: 'Approval', kind: 'list', query: L({ type: 'leave|bill|product', status: 'pending|approved|rejected' }),
    note: 'Types the role may see: admin + manager = leave, bill, product. hr = leave only (APPROVAL_RIGHTS in roles.ts).' },
  { module: 'Approvals', screens: ['Approvals'], name: 'Approve request', method: 'POST', path: 'approvals/{id}/approve', perm: 'approvals.approve', roles: { admin: 'all', manager: 'branch', hr: 'hr' }, entity: 'Approval', kind: 'action', params: ID('Approval'), body: { remarks: 'string' }, bodyExample: { remarks: 'Approved for the dates asked' }, statusAfter: 'approved' },
  { module: 'Approvals', screens: ['Approvals'], name: 'Reject request', method: 'POST', path: 'approvals/{id}/reject', perm: 'approvals.reject', roles: { admin: 'all', manager: 'branch', hr: 'hr' }, entity: 'Approval', kind: 'action', params: ID('Approval'), body: { remarks: 'string! reason' }, bodyExample: { remarks: 'Staff short that day' }, statusAfter: 'rejected' },

  /* ---------- Attendance (own, geofence) ---------- */
  { module: 'Attendance', screens: ['Home - Mark attendance'], name: 'Today attendance', method: 'GET', path: 'attendance/today', perm: 'attendance.view', roles: all('own'), entity: 'AttendanceEvent', kind: 'view', noId: true },
  { module: 'Attendance', screens: ['Home - Mark attendance'], name: 'Check in', method: 'POST', path: 'attendance/check-in', perm: 'attendance.create', roles: all('own'), entity: 'AttendanceEvent', kind: 'create', note: 'Rejected with 422 when `mocked` = true (fake GPS) or the user is outside the branch range.' },
  { module: 'Attendance', screens: ['Home - Mark attendance', 'Auto logout'], name: 'Check out', method: 'POST', path: 'attendance/check-out', perm: 'attendance.update', roles: all('own'), entity: 'AttendanceEvent', kind: 'create', bodyExtra: { reason: 'user|auto_out_of_range' } },
  { module: 'Attendance', screens: ['Attendance History'], name: 'My attendance history', method: 'GET', path: 'attendance/history', perm: 'attendance.list', roles: all('own'), entity: 'AttendanceEvent', kind: 'list', query: L({ from: 'date', to: 'date', type: 'login|check_in|logout|auto_logout' }) },

  /* ---------- Leads ---------- */
  ...crud('Leads', 'Lead', 'leads', ['Leads', 'Add Lead'], { admin: 'all', manager: 'branch', telecaller: 'assigned' }, { list: true, form: true, conflict: 'This lead has follow-ups. Close them first.',  view: true, create: true, update: true, delete: true, filters: { status: 'new|contacted|followUp|converted|lost', source: 'string', branch: 'string', telecaller: 'string', date: 'all|today|week|month', from: 'date', to: 'date' } }),
  { module: 'Leads', screens: ['Leads', 'Add Lead'], name: 'Lead dropdown options', method: 'GET', path: 'leads/options', perm: 'leads.list', roles: { admin: 'all', manager: 'branch', telecaller: 'assigned' }, entity: null, response: { sources: ['Instagram', 'Facebook', 'Walk-in', 'Referral'], services: ['Hair treatment', 'Skin treatment', 'Slimming', 'Laser'], branches: ['Renew Madurai', 'Chennai'], telecallers: ['Sathya', 'Thiru'] } },
  { module: 'Leads', screens: ['Leads (top cards)'], name: 'Lead statistics', method: 'GET', path: 'leads/stats', perm: 'leads.list', roles: { admin: 'all', manager: 'branch', telecaller: 'assigned' }, entity: null, response: { total: 128, follow_ups_today: 9, overdue: 4, not_contacted: 17, conversion_rate: 21 } },

  /* ---------- Follow-ups ---------- */
  { module: 'Follow-ups', screens: ['Follow-ups'], name: 'List follow-ups', method: 'GET', path: 'follow-ups', perm: 'followups.list', roles: { admin: 'all', manager: 'branch', telecaller: 'assigned' }, entity: 'FollowUp', kind: 'list', query: L({ state: 'pending|completed|appointment', type: 'call|visit|whatsapp', source: 'string', branch: 'string', telecaller: 'string', date: 'all|today|week|month' }) },
  { module: 'Follow-ups', screens: ['Follow-ups (top cards)'], name: 'Follow-up statistics', method: 'GET', path: 'follow-ups/stats', perm: 'followups.list', roles: { admin: 'all', manager: 'branch', telecaller: 'assigned' }, entity: null, response: { total_leads: 40, total: 62, due_today: 9, completed: 31, appointments: 6 } },
  { module: 'Follow-ups', screens: ['Follow-up Detail'], name: 'Follow-up detail with notes', method: 'GET', path: 'follow-ups/{id}', perm: 'followups.view', roles: { admin: 'all', manager: 'branch', telecaller: 'assigned' }, entity: 'FollowUp', kind: 'view', params: ID('Follow-up'), withDetail: true },
  { module: 'Follow-ups', screens: ['Follow-up Detail'], name: 'Add call note / update follow-up', method: 'POST', path: 'follow-ups/{id}/notes', perm: 'followups.update', roles: { admin: 'all', manager: 'branch', telecaller: 'assigned' }, entity: 'FollowUp', kind: 'action', params: ID('Follow-up'), body: { text: 'string! note', state: 'pending|completed|appointment', next_date: 'datetime (next follow-up)' }, bodyExample: { text: 'Booked appointment', state: 'appointment', next_date: null }, withDetail: true },

  /* ---------- Call center ---------- */
  { module: 'Call Center', screens: ['Call Center - Calls'], name: 'List calls', method: 'GET', path: 'calls', perm: 'calls.list', roles: { admin: 'all', manager: 'branch', telecaller: 'own' }, entity: 'CallRecord', kind: 'list', query: L({ direction: 'Inbound|Outbound', status: 'Completed|Missed', outcome: 'string', branch: 'string', telecaller: 'string', from: 'date', to: 'date' }) },
  { module: 'Call Center', screens: ['Call Center - Overview'], name: 'Call summary (last 30 days)', method: 'GET', path: 'calls/summary', perm: 'calls.list', roles: { admin: 'all', manager: 'branch', telecaller: 'own' }, entity: 'CallSummary', kind: 'view', noId: true, query: { from: 'date', to: 'date', branch: 'string' } },
  { module: 'Call Center', screens: ['Call Center - Calls (play)'], name: 'Call recording URL', method: 'GET', path: 'calls/{id}/recording', perm: 'calls.view', roles: { admin: 'all', manager: 'branch', telecaller: 'own' }, entity: null, params: ID('Call'), response: { url: 'https://crm.renewhairandskincare.com/recordings/OUT-20261124130832-NJAY2.mp3', expires_in: 300 } },

  /* ---------- Appointments ---------- */
  ...crud('Appointments', 'Appointment', 'appointments', ['Appointments', 'Add Appointment'], { admin: 'all', manager: 'branch', staff: 'branch' }, { list: true, form: true,  view: true, create: true, update: true, delete: true, filters: { status: 'scheduled|consultation|awaitingTerms|converted|cancelled', date: 'YYYY-MM-DD', from: 'date', to: 'date', branch: 'string', doctor: 'string', period: 'morning|afternoon|evening' }, deleteNote: 'Cancels the appointment (soft delete, status = cancelled).' }),

  /* ---------- Customers ---------- */
  ...crud('Customers', 'Customer', 'customers', ['Customers'], { admin: 'all', manager: 'branch', staff: 'branch' }, { list: true, view: true, filters: { segment: 'new|regular|vip', status: 'active|inactive', payment: 'paid|partial|unpaid', date: 'all|week|month|older', branch: 'string' } }),
  { module: 'Customers', screens: ['Add Treatment'], name: 'Start treatment (bill)', method: 'POST', path: 'customers/{id}/treatments', perm: 'customers.create', roles: { admin: 'all', manager: 'branch', staff: 'branch' }, entity: 'Customer', kind: 'action', params: ID('Customer'), body: { treatment: 'string!', sittings: 'number!', amount: 'number!', paid: 'number!' }, bodyExample: { treatment: 'PRP Hair Therapy', sittings: 4, amount: 24000, paid: 6000 } },

  /* ---------- HR: employees ---------- */
  ...crud('HR - Employees', 'Employee', 'hr/employees', ['HR Management - Employees'], { admin: 'all', hr: 'hr' }, { list: true, view: true, filters: { status: 'Active|Onboarding|On Notice', branch: 'string', department: 'string', designation: 'string' } }),
  { module: 'HR - Employees', screens: ['Employee Detail - Profile / Salary'], name: 'Employee profile + salary', method: 'GET', path: 'hr/employees/{id}/profile', perm: 'hr.employees.view', roles: { admin: 'all', hr: 'hr' }, entity: 'EmployeeProfile', kind: 'view', params: ID('Employee') },
  { module: 'HR - Employees', screens: ['Employee Detail - Attendance'], name: 'Employee attendance', method: 'GET', path: 'hr/employees/{id}/attendance', perm: 'hr.attendance.view', roles: { admin: 'all', hr: 'hr' }, entity: 'AttendanceDay', kind: 'list', params: ID('Employee'), query: { from: 'date', to: 'date', page: 'number', per_page: 'number' } },
  { module: 'HR - Employees', screens: ['Employee Detail - Payslips'], name: 'Employee payslips', method: 'GET', path: 'hr/employees/{id}/payslips', perm: 'hr.payroll.view', roles: { admin: 'all', hr: 'hr' }, entity: 'Payslip', kind: 'list', params: ID('Employee'), query: { year: 'number' } },
  { module: 'HR - Employees', screens: ['Employee Detail - Leave'], name: 'Employee leaves + balances', method: 'GET', path: 'hr/employees/{id}/leaves', perm: 'hr.leave.view', roles: { admin: 'all', hr: 'hr' }, entity: 'LeaveRecord', kind: 'list', params: ID('Employee'), extraData: { balances: 'LeaveBalance' } },
  { module: 'HR - Employees', screens: ['Employee Detail - Appraisals'], name: 'Employee appraisals + bonuses', method: 'GET', path: 'hr/employees/{id}/appraisals', perm: 'hr.appraisals.view', roles: { admin: 'all', hr: 'hr' }, entity: 'AppraisalRecord', kind: 'list', params: ID('Employee'), extraData: { bonuses: 'BonusRecord' } },
  { module: 'HR - Employees', screens: ['Employee Detail - Tasks'], name: 'Employee tasks', method: 'GET', path: 'hr/employees/{id}/tasks', perm: 'hr.tasks.view', roles: { admin: 'all', hr: 'hr' }, entity: 'EmployeeTask', kind: 'list', params: ID('Employee') },

  /* ---------- HR: team attendance ---------- */
  { module: 'HR - Attendance', screens: ['HR Management - Attendance', 'Dashboard team attendance'], name: 'Team attendance for a day', method: 'GET', path: 'hr/attendance', perm: 'hr.attendance.list', roles: { admin: 'all', manager: 'branch', hr: 'hr' }, entity: 'TeamAttendance', kind: 'list', query: L({ date: 'date (default today)', status: 'Present|Late|Half Day|Absent|On Leave', branch: 'string' }),
    note: 'Manager gets this only for the dashboard team widget (own branch). The HR Management screen itself is admin + hr.' },

  /* ---------- HR: leave & permission ---------- */
  ...crud('HR - Leave', 'LeaveRecord', 'hr/leave-requests', ['HR Management - Leave & Permission'], { admin: 'all', hr: 'hr' }, { list: true, view: false, create: false, filters: { kind: 'Leave|Permission|Notice', status: 'Pending|Approved|Rejected', employee_id: 'string', from: 'date', to: 'date' } }),
  { module: 'HR - Leave', screens: ['HR Management - Leave & Permission'], name: 'Approve leave request', method: 'POST', path: 'hr/leave-requests/{id}/approve', perm: 'hr.leave.approve', roles: { admin: 'all', hr: 'hr' }, entity: 'LeaveRecord', kind: 'action', params: ID('Leave request'), body: { remarks: 'string' }, bodyExample: { remarks: '' }, statusAfter: 'Approved' },
  { module: 'HR - Leave', screens: ['HR Management - Leave & Permission'], name: 'Reject leave request', method: 'POST', path: 'hr/leave-requests/{id}/reject', perm: 'hr.leave.reject', roles: { admin: 'all', hr: 'hr' }, entity: 'LeaveRecord', kind: 'action', params: ID('Leave request'), body: { remarks: 'string! reason' }, bodyExample: { remarks: 'Staff short that day' }, statusAfter: 'Rejected' },

  /* ---------- HR: recruitment ---------- */
  ...crud('HR - Recruitment', 'ManpowerRequest', 'hr/manpower-requests', ['HR Management - Recruitment (Manpower)'], { admin: 'all', hr: 'hr' }, { list: true, form: true, view: false, create: true, filters: { status: 'Pending|Approved|Rejected', branch: 'string', department: 'string' } }),
  { module: 'HR - Recruitment', screens: ['HR Management - Recruitment'], name: 'Approve manpower request', method: 'POST', path: 'hr/manpower-requests/{id}/approve', perm: 'hr.recruitment.approve', roles: { admin: 'all' }, entity: 'ManpowerRequest', kind: 'action', params: ID('Manpower request'), body: { remarks: 'string' }, bodyExample: { remarks: '' }, statusAfter: 'Approved' },
  { module: 'HR - Recruitment', screens: ['HR Management - Recruitment'], name: 'Reject manpower request', method: 'POST', path: 'hr/manpower-requests/{id}/reject', perm: 'hr.recruitment.reject', roles: { admin: 'all' }, entity: 'ManpowerRequest', kind: 'action', params: ID('Manpower request'), body: { remarks: 'string! reason' }, bodyExample: { remarks: 'Budget not approved' }, statusAfter: 'Rejected' },
  ...crud('HR - Recruitment', 'Vacancy', 'hr/vacancies', ['HR Management - Recruitment (Vacancies)'], { admin: 'all', hr: 'hr' }, { list: true, view: false, filters: { branch: 'string' } }),
  ...crud('HR - Recruitment', 'Candidate', 'hr/candidates', ['HR Management - Recruitment (Candidates)'], { admin: 'all', hr: 'hr' }, { list: true, view: false, update: true, filters: { stage: 'Applied|Screening|Interview|Offer', role: 'string', source: 'string' } }),

  /* ---------- HR: payroll ---------- */
  { module: 'HR - Payroll', screens: ['HR Management - Payroll'], name: 'Payroll run for a month', method: 'GET', path: 'hr/payroll', perm: 'hr.payroll.list', roles: { admin: 'all', hr: 'hr' }, entity: 'PayrollLine', kind: 'list', query: L({ month: 'YYYY-MM (default current)', branch: 'string' }), extraData: { totals: 'PayrollTotals {gross, bonus, lop, deductions, net}' } },
  { module: 'HR - Payroll', screens: ['HR Management - Payroll'], name: 'Process payroll', method: 'POST', path: 'hr/payroll/process', perm: 'hr.payroll.approve', roles: { admin: 'all' }, entity: null, body: { month: 'YYYY-MM!' }, bodyExample: { month: '2026-12' }, response: { month: '2026-12', processed: 4, status: 'Draft' } },

  /* ---------- HR: appraisals & bonus ---------- */
  ...crud('HR - Appraisals', 'AppraisalRecord', 'hr/appraisals', ['HR Management - Appraisals & Bonus'], { admin: 'all', hr: 'hr' }, { list: true, form: true, view: false, create: true, filters: { status: 'Submitted|Approved|Released|Rejected', employee_id: 'string', cycle: 'string' } }),
  { module: 'HR - Appraisals', screens: ['HR Management - Appraisals & Bonus'], name: 'Approve appraisal', method: 'POST', path: 'hr/appraisals/{id}/approve', perm: 'hr.appraisals.approve', roles: { admin: 'all' }, entity: 'AppraisalRecord', kind: 'action', params: ID('Appraisal'), body: { remarks: 'string' }, bodyExample: { remarks: '' }, statusAfter: 'Approved' },
  { module: 'HR - Appraisals', screens: ['HR Management - Appraisals & Bonus'], name: 'Release appraisal', method: 'POST', path: 'hr/appraisals/{id}/release', perm: 'hr.appraisals.status_update', roles: { admin: 'all', hr: 'hr' }, entity: 'AppraisalRecord', kind: 'action', params: ID('Appraisal'), statusAfter: 'Released' },
  ...crud('HR - Appraisals', 'BonusRecord', 'hr/bonuses', ['HR Management - Appraisals & Bonus'], { admin: 'all', hr: 'hr' }, { list: true, form: true, view: false, create: true, filters: { status: 'Submitted|Approved|Released|Rejected', employee_id: 'string', pay_month: 'string' } }),
  { module: 'HR - Appraisals', screens: ['HR Management - Appraisals & Bonus'], name: 'Approve bonus', method: 'POST', path: 'hr/bonuses/{id}/approve', perm: 'hr.bonuses.approve', roles: { admin: 'all' }, entity: 'BonusRecord', kind: 'action', params: ID('Bonus'), body: { remarks: 'string' }, bodyExample: { remarks: '' }, statusAfter: 'Approved' },

  /* ---------- Franchise ---------- */
  ...crud('Franchise', 'Franchise', 'franchises', ['Franchise', 'Franchise Detail'], { admin: 'all' }, { list: true, conflict: 'This franchise still has 3 employees.',  view: true, delete: true, filters: { status: 'Active|Pending|Inactive', city: 'string', state: 'string' } }),

  /* ---------- Branch ---------- */
  ...crud('Branch', 'Branch', 'branches', ['Branch', 'Branch Detail'], { admin: 'all', manager: 'branch' }, { list: true, conflict: 'This branch still has 2 employees.',  view: true, delete: true, deleteRoles: { admin: 'all' }, filters: { status: 'Active|Inactive', city: 'string', state: 'string' } }),
];

function plural(w) {
  return /(ch|sh|s|x)$/.test(w) ? w + "es" : /[^aeiou]y$/.test(w) ? w.slice(0, -1) + "ies" : w + "s";
}
function all(scope) { return ALL.reduce((o, r) => ({ ...o, [r]: scope }), {}); }

/** Builds the standard list / view / create / update / delete endpoints of one entity */
function crud(module, entity, path, screens, roles, o) {
  const out = [];
  const key = path.replace(/\//g, '.').replace(/-/g, '_');
  const nice = entity.replace(/([A-Z])/g, ' $1').trim();
  const idp = ID(nice);
  if (o.list) out.push({ module, screens, name: `List ${plural(nice)}`, method: 'GET', path, perm: `${key}.list`, roles, entity, kind: 'list', query: L(o.filters) });
  if (o.form) out.push({ module, screens, name: `${nice} form schema`, method: 'GET', path: `${path}/form`, perm: `${key}.${o.update ? 'update' : 'create'}`, roles, entity, kind: 'form', query: { id: 'optional: record id when editing' } });
  if (o.view) out.push({ module, screens, name: `View ${nice}`, method: 'GET', path: `${path}/{id}`, perm: `${key}.view`, roles, entity, kind: 'view', params: idp });
  if (o.create) out.push({ module, screens, name: `Create ${nice}`, method: 'POST', path, perm: `${key}.create`, roles, entity, kind: 'create' });
  if (o.update) out.push({ module, screens, name: `Update ${nice}`, method: 'PUT', path: `${path}/{id}`, perm: `${key}.update`, roles, entity, kind: 'update', params: idp });
  if (o.delete) out.push({ module, screens, name: `Delete ${nice}`, method: 'DELETE', path: `${path}/{id}`, perm: `${key}.delete`, roles: o.deleteRoles || roles, entity, kind: 'delete', params: idp, note: o.deleteNote, conflict: o.conflict });
  return out;
}

/* Which screens exist (route -> who may open it) for SCREEN_API_MAPPING and ROLE matrix */
const MENU_KEY_OF = (route) => ({ Leads: 'leadManagement', AddLead: 'leadManagement', FollowUps: 'leadManagement', FollowUpDetail: 'leadManagement', CallCenter: 'teleCaller', Appointments: 'appointment', AddAppointment: 'appointment', Customers: 'customerManagement', AddTreatment: 'customerManagement', Franchise: 'franchiseManagement', FranchiseDetail: 'franchiseManagement', Branch: 'branchManagement', BranchDetail: 'branchManagement', Notifications: 'bell icon', Profile: 'tab profile', 'MainTabs': 'tab home', 'MainTabs (Home)': 'tab home', AttendanceHistory: 'tab attendance', Approvals: 'dashboard approval hub', EmployeeDetail: 'hrManagement' }[route] || (route.startsWith('HRManagement') ? 'hrManagement' : 'n/a'));

const SCREENS = [
  { name: 'Splash', menuKey: MENU_KEY_OF('Splash'), route: 'Splash', roles: ALL, purpose: 'Start-up, checks saved login', actions: [] },
  { name: 'Login', menuKey: MENU_KEY_OF('Login'), route: 'Login', roles: ALL, purpose: 'Sign in with employee code', actions: ['Login'] },
  { name: 'Dashboard (MainTabs)', menuKey: MENU_KEY_OF('MainTabs'), route: 'MainTabs', roles: ALL, purpose: 'Role based widgets: approvals, KPIs, team, revenue, leads, calls, stock', actions: ['Open approvals', 'Open notifications', 'Quick actions'], endpoints: ['GET dashboard', 'GET approvals', 'GET notifications', 'GET hr/attendance'] },
  { name: 'Profile', menuKey: MENU_KEY_OF('Profile'), route: 'Profile', roles: ALL, purpose: 'My profile and editable contact details', actions: ['View', 'Edit contact details'], endpoints: ['GET profile', 'PUT profile'] },
  { name: 'Notifications', menuKey: MENU_KEY_OF('Notifications'), route: 'Notifications', roles: ALL, purpose: 'Notification list', actions: ['Open', 'Mark read', 'Mark all read'], endpoints: ['GET notifications', 'PATCH notifications/{id}/read', 'POST notifications/read-all'] },
  { name: 'Attendance History', menuKey: MENU_KEY_OF('AttendanceHistory'), route: 'AttendanceHistory', roles: ALL, purpose: 'My login / check-in / logout events', actions: ['View'], endpoints: ['GET attendance/history'] },
  { name: 'Home - Mark attendance', menuKey: MENU_KEY_OF('MainTabs (Home)'), route: 'MainTabs (Home)', roles: ALL, purpose: 'Geofenced check in / out', actions: ['Check in', 'Check out'], endpoints: ['GET attendance/today', 'POST attendance/check-in', 'POST attendance/check-out'] },
  { name: 'Approvals', menuKey: MENU_KEY_OF('Approvals'), route: 'Approvals', roles: ['admin', 'manager', 'hr'], purpose: 'Approve / reject leave, bill, product requests', actions: ['Approve', 'Reject'], endpoints: ['GET approvals', 'POST approvals/{id}/approve', 'POST approvals/{id}/reject'] },
  { name: 'Leads', menuKey: MENU_KEY_OF('Leads'), route: 'Leads', roles: ['admin', 'manager', 'telecaller'], purpose: 'Lead list with filters and stats', actions: ['Search', 'Filter', 'View', 'Edit', 'Delete'], endpoints: ['GET leads', 'GET leads/stats', 'GET leads/options', 'DELETE leads/{id}'] },
  { name: 'Add / Edit Lead', menuKey: MENU_KEY_OF('AddLead'), route: 'AddLead', roles: ['admin', 'manager', 'telecaller'], purpose: 'Create or edit a lead', actions: ['Create', 'Update'], endpoints: ['POST leads', 'PUT leads/{id}', 'GET leads/options'] },
  { name: 'Follow-ups', menuKey: MENU_KEY_OF('FollowUps'), route: 'FollowUps', roles: ['admin', 'manager', 'telecaller'], purpose: 'Follow-up queue', actions: ['Search', 'Filter'], endpoints: ['GET follow-ups', 'GET follow-ups/stats'] },
  { name: 'Follow-up Detail', menuKey: MENU_KEY_OF('FollowUpDetail'), route: 'FollowUpDetail', roles: ['admin', 'manager', 'telecaller'], purpose: 'Lead details and call notes', actions: ['Add note', 'Change state'], endpoints: ['GET follow-ups/{id}', 'POST follow-ups/{id}/notes'] },
  { name: 'Call Center', menuKey: MENU_KEY_OF('CallCenter'), route: 'CallCenter', roles: ['admin', 'manager', 'telecaller'], purpose: 'Calls list + overview', actions: ['Filter', 'Play recording'], endpoints: ['GET calls', 'GET calls/summary', 'GET calls/{id}/recording'] },
  { name: 'Appointments', menuKey: MENU_KEY_OF('Appointments'), route: 'Appointments', roles: ['admin', 'manager', 'staff'], purpose: 'Appointment list by date / status', actions: ['Filter', 'View', 'Cancel'], endpoints: ['GET appointments', 'PUT appointments/{id}', 'DELETE appointments/{id}'] },
  { name: 'Add Appointment', menuKey: MENU_KEY_OF('AddAppointment'), route: 'AddAppointment', roles: ['admin', 'manager', 'staff'], purpose: 'Book appointment', actions: ['Create'], endpoints: ['POST appointments'] },
  { name: 'Customers', menuKey: MENU_KEY_OF('Customers'), route: 'Customers', roles: ['admin', 'manager', 'staff'], purpose: 'Customer list + treatment progress', actions: ['Search', 'Filter', 'View'], endpoints: ['GET customers', 'GET customers/{id}'] },
  { name: 'Add Treatment', menuKey: MENU_KEY_OF('AddTreatment'), route: 'AddTreatment', roles: ['admin', 'manager', 'staff'], purpose: 'Start a treatment course and bill', actions: ['Create'], endpoints: ['POST customers/{id}/treatments'] },
  { name: 'HR Management - Employees', menuKey: MENU_KEY_OF('HRManagement (tab 1)'), route: 'HRManagement (tab 1)', roles: ['admin', 'hr'], purpose: 'Employee list', actions: ['Search', 'Filter', 'Open detail'], endpoints: ['GET hr/employees'] },
  { name: 'HR Management - Attendance', menuKey: MENU_KEY_OF('HRManagement (tab 2)'), route: 'HRManagement (tab 2)', roles: ['admin', 'hr'], purpose: 'Team attendance by day', actions: ['Pick day', 'Filter'], endpoints: ['GET hr/attendance'] },
  { name: 'HR Management - Leave & Permission', menuKey: MENU_KEY_OF('HRManagement (tab 3)'), route: 'HRManagement (tab 3)', roles: ['admin', 'hr'], purpose: 'Leave requests', actions: ['Approve', 'Reject'], endpoints: ['GET hr/leave-requests', 'POST hr/leave-requests/{id}/approve', 'POST hr/leave-requests/{id}/reject'] },
  { name: 'HR Management - Recruitment', menuKey: MENU_KEY_OF('HRManagement (tab 4)'), route: 'HRManagement (tab 4)', roles: ['admin', 'hr'], purpose: 'Manpower requests, vacancies, candidates', actions: ['Approve', 'Reject', 'Move stage'], endpoints: ['GET hr/manpower-requests', 'POST hr/manpower-requests', 'POST hr/manpower-requests/{id}/approve', 'POST hr/manpower-requests/{id}/reject', 'GET hr/vacancies', 'GET hr/candidates', 'PUT hr/candidates/{id}'] },
  { name: 'HR Management - Payroll', menuKey: MENU_KEY_OF('HRManagement (tab 5)'), route: 'HRManagement (tab 5)', roles: ['admin', 'hr'], purpose: 'Monthly payroll run', actions: ['Change month', 'Process'], endpoints: ['GET hr/payroll', 'POST hr/payroll/process'] },
  { name: 'HR Management - Appraisals & Bonus', menuKey: MENU_KEY_OF('HRManagement (tab 6)'), route: 'HRManagement (tab 6)', roles: ['admin', 'hr'], purpose: 'Appraisals and bonuses', actions: ['Create', 'Approve', 'Release'], endpoints: ['GET hr/appraisals', 'POST hr/appraisals', 'POST hr/appraisals/{id}/approve', 'POST hr/appraisals/{id}/release', 'GET hr/bonuses', 'POST hr/bonuses', 'POST hr/bonuses/{id}/approve'] },
  { name: 'HR Management - Tasks & Tracking', menuKey: MENU_KEY_OF('HRManagement (tab 7)'), route: 'HRManagement (tab 7)', roles: ['admin', 'hr'], purpose: 'Placeholder tab in the app today', actions: [], endpoints: ['GET hr/employees/{id}/tasks'] },
  { name: 'Employee Detail', menuKey: MENU_KEY_OF('EmployeeDetail'), route: 'EmployeeDetail', roles: ['admin', 'hr'], purpose: 'Profile, salary, attendance, payslips, leave, appraisals, tasks of one employee', actions: ['Switch tabs'], endpoints: ['GET hr/employees/{id}', 'GET hr/employees/{id}/profile', 'GET hr/employees/{id}/attendance', 'GET hr/employees/{id}/payslips', 'GET hr/employees/{id}/leaves', 'GET hr/employees/{id}/appraisals', 'GET hr/employees/{id}/tasks'] },
  { name: 'Franchise', menuKey: MENU_KEY_OF('Franchise'), route: 'Franchise', roles: ['admin'], purpose: 'Franchise list (view / delete only)', actions: ['Search', 'View', 'Delete'], endpoints: ['GET franchises', 'DELETE franchises/{id}'] },
  { name: 'Franchise Detail', menuKey: MENU_KEY_OF('FranchiseDetail'), route: 'FranchiseDetail', roles: ['admin'], purpose: 'One franchise', actions: ['View', 'Delete'], endpoints: ['GET franchises/{id}', 'DELETE franchises/{id}'] },
  { name: 'Branch', menuKey: MENU_KEY_OF('Branch'), route: 'Branch', roles: ['admin', 'manager'], purpose: 'Branch list (view / delete only)', actions: ['Search', 'View', 'Delete (admin)'], endpoints: ['GET branches', 'DELETE branches/{id}'] },
  { name: 'Branch Detail', menuKey: MENU_KEY_OF('BranchDetail'), route: 'BranchDetail', roles: ['admin', 'manager'], purpose: 'One branch', actions: ['View', 'Delete (admin)'], endpoints: ['GET branches/{id}', 'DELETE branches/{id}'] },
  { name: 'Module / Section pages', menuKey: MENU_KEY_OF('Module, SectionDetail'), route: 'Module, SectionDetail', roles: ALL, purpose: 'Drawer module landing pages; stat chips come from the module list endpoints', actions: ['Open'], endpoints: [] },
];

/** stats cards + tabs the server sends with each list: [key, label, icon, tone] */
const LIST_META = {
  leads: { stats: [['total', 'Total leads', 'target', 'blue'], ['new', 'New', 'plus', 'green'], ['converted', 'Converted', 'check', 'purple'], ['lost', 'Lost', 'alert', 'red']] },
  'follow-ups': { stats: [['total', 'Total', 'refresh', 'blue'], ['due_today', 'Due today', 'calendar', 'amber'], ['completed', 'Completed', 'check', 'green'], ['appointments', 'Appointments', 'calendar', 'purple']] },
  calls: { stats: [['total', 'Calls', 'phone', 'blue'], ['answered', 'Answered', 'check', 'green'], ['missed', 'Missed', 'alert', 'red'], ['converted', 'Converted', 'target', 'purple']], tabs: [['calls', 'Calls'], ['overview', 'Overview']] },
  appointments: { stats: [['today', 'Today', 'calendar', 'blue'], ['upcoming', 'Upcoming', 'refresh', 'green'], ['converted', 'Converted', 'check', 'purple'], ['cancelled', 'Cancelled', 'alert', 'red']] },
  customers: { stats: [['total', 'Customers', 'users', 'blue'], ['new_this_month', 'New this month', 'plus', 'green'], ['returning', 'Returning', 'refresh', 'purple'], ['balance_due', 'Balance due', 'wallet', 'amber']] },
  approvals: { stats: [['pending', 'Pending', 'alert', 'amber'], ['approved', 'Approved', 'check', 'green'], ['rejected', 'Rejected', 'close', 'red']], tabs: [['leave', 'Leave'], ['bill', 'Bills'], ['product', 'Products']] },
  notifications: { stats: [['unread', 'Unread', 'bell', 'amber']] },
  franchises: { stats: [['total', 'Franchises', 'map', 'blue'], ['active', 'Active', 'check', 'green'], ['pending', 'Pending', 'refresh', 'amber']] },
  branches: { stats: [['total', 'Branches', 'building', 'blue'], ['active', 'Active', 'check', 'green'], ['inactive', 'Inactive', 'alert', 'red']] },
  'hr/employees': { stats: [['total', 'Employees', 'users', 'blue'], ['active', 'Active', 'check', 'green'], ['onboarding', 'Onboarding', 'plus', 'amber'], ['on_notice', 'On notice', 'alert', 'red']], tabs: [['employees', 'Employees'], ['attendance', 'Attendance'], ['leave', 'Leave & Permission'], ['recruitment', 'Recruitment'], ['payroll', 'Payroll'], ['appraisals', 'Appraisals & Bonus'], ['tasks', 'Tasks & Tracking']] },
  'hr/attendance': { stats: [['present', 'Present', 'check', 'green'], ['late', 'Late', 'clock', 'amber'], ['absent', 'Absent', 'close', 'red'], ['on_leave', 'On leave', 'calendar', 'purple']] },
  'hr/leave-requests': { stats: [['pending', 'Pending', 'alert', 'amber'], ['approved', 'Approved', 'check', 'green'], ['rejected', 'Rejected', 'close', 'red']] },
  'hr/manpower-requests': { stats: [['pending', 'Pending', 'alert', 'amber'], ['approved', 'Approved', 'check', 'green'], ['positions', 'Open positions', 'users', 'blue']] },
  'hr/vacancies': { stats: [['vacancies', 'Vacancies', 'briefcase', 'blue'], ['applicants', 'Applicants', 'users', 'green']] },
  'hr/candidates': { stats: [['applied', 'Applied', 'plus', 'blue'], ['interview', 'Interview', 'phone', 'amber'], ['offer', 'Offer', 'check', 'green']] },
  'hr/payroll': { stats: [['gross', 'Gross', 'wallet', 'blue'], ['deductions', 'Deductions', 'minus', 'red'], ['net', 'Net pay', 'check', 'green']] },
  'hr/appraisals': { stats: [['submitted', 'Submitted', 'alert', 'amber'], ['approved', 'Approved', 'check', 'green'], ['released', 'Released', 'check', 'purple']] },
  'hr/bonuses': { stats: [['submitted', 'Submitted', 'alert', 'amber'], ['approved', 'Approved', 'check', 'green'], ['released', 'Released', 'check', 'purple']] },
};

module.exports = { LIST_META,  BASE_URL, ROLES, ALL, ENTITIES, ENDPOINTS, SCREENS };
