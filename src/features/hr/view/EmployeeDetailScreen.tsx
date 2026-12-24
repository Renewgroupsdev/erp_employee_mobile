import React, { memo, ReactNode, useMemo, useState } from 'react';
import { Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemeColors } from '../../../core/theme/colors';
import { useAppThemeContext } from '../../../core/theme/useAppTheme';
import useThemedStyles from '../../../core/theme/useThemedStyles';
import { ICON_REGISTRY } from '../../../navigation/dynamic/iconRegistry';
import { ScreenProps } from '../../../navigation/types';
import {
  BuildingIcon,
  CalendarIcon,
  CloseIcon,
  GridIcon,
  IconProps,
  IdCardIcon,
  MailIcon,
  PhoneIcon,
  ShieldIcon,
  UserIcon,
} from '../../../shared/icons/Icons';
import { cardShadow, getTint, Tint } from '../../../shared/ui/tint';
import {
  AttendanceStatus,
  DETAIL_TABS,
  DetailTabKey,
  Employee,
  EmployeeProfile,
  EmployeeStatus,
  formatRupees,
} from '../model/hr';
import { HrService } from '../service/hrService';
import { useHrLoad } from '../viewmodel/useHrLoad';
import HrStatus from './HrStatus';

type Tone = 'green' | 'orange' | 'purple' | 'red' | 'blue' | 'gray';

const STATUS_TINT: Record<EmployeeStatus, Tint> = { Active: 'green', Onboarding: 'primary', 'On Notice': 'orange' };
const ATT_TONE: Record<AttendanceStatus, Tone> = {
  Present: 'green',
  Late: 'orange',
  'Half Day': 'purple',
  Absent: 'red',
  'On Leave': 'blue',
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Whole months from the joining date ("07 Dec 2026") to today; '-' when the date is missing/unreadable */
const tenureText = (joined: string) => {
  const [d, m, y] = (joined || '').split(' ');
  const mi = MONTHS.indexOf(m);
  if (!d || mi < 0 || !Number(y)) {
    return '-';
  }
  const now = new Date();
  return `${Math.max(0, (now.getFullYear() - Number(y)) * 12 + now.getMonth() - mi)} mo`;
};

const pad2 = (n: number) => `${n}`.padStart(2, '0');
/** First and last day of the current month as ISO dates (attendance from/to query) */
const currentMonthRange = () => {
  const now = new Date();
  const y = now.getFullYear();
  const mo = now.getMonth();
  return { from: `${y}-${pad2(mo + 1)}-01`, to: `${y}-${pad2(mo + 1)}-${pad2(new Date(y, mo + 1, 0).getDate())}` };
};

const useTone = () => {
  const { colors } = useAppThemeContext();
  return (t: Tone) => {
    switch (t) {
      case 'green': return { bg: colors.successSoft, fg: colors.successText };
      case 'orange': return { bg: colors.tintOrangeBg, fg: colors.tintOrange };
      case 'purple': return { bg: colors.tintPurpleBg, fg: colors.tintPurple };
      case 'red': return { bg: colors.errorBackground, fg: colors.error };
      case 'blue': return { bg: colors.primarySoft, fg: colors.primarySoftText };
      default: return { bg: colors.mutedChip, fg: colors.textSecondary };
    }
  };
};

/* ---------- small shared pieces ---------- */

const Pill = memo(({ label, tone }: { label: string; tone: Tone }) => {
  const styles = useThemedStyles(makeStyles);
  const t = useTone()(tone);
  return (
    <View style={[styles.pill, { backgroundColor: t.bg }]}>
      <View style={[styles.pillDot, { backgroundColor: t.fg }]} />
      <Text style={[styles.pillText, { color: t.fg }]}>{label}</Text>
    </View>
  );
});

const Card = memo(({ children, style }: { children: ReactNode; style?: object }) => {
  const { colors, isDark } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  return <View style={[styles.card, cardShadow(colors, isDark, false), style]}>{children}</View>;
});

const Section = memo(({ title, icon: Icon, badge, children }: { title: string; icon: React.ComponentType<IconProps>; badge?: string; children: ReactNode }) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  return (
    <Card>
      <View style={styles.sectionHead}>
        <View style={styles.sectionIcon}>
          <Icon color={colors.onPrimary} size={16} />
        </View>
        <Text style={[styles.sectionTitle, styles.flex]}>{title}</Text>
        {badge ? (
          <View style={styles.countBadge}>
            <Text style={styles.countText}>{badge}</Text>
          </View>
        ) : null}
      </View>
      {children}
    </Card>
  );
});

const Field = memo(({ label, value }: { label: string; value: string }) => {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.fieldValue}>{value || '-'}</Text>
    </View>
  );
});

const Row2 = ({ children }: { children: ReactNode }) => <View style={useThemedStyles(makeStyles).row2}>{children}</View>;

const Empty = memo(({ text }: { text: string }) => {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.dashed}>
      <Text style={styles.muted}>{text}</Text>
    </View>
  );
});

const Bar = memo(({ pct, color }: { pct: number; color: string }) => {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.bar}>
      <View style={[styles.barFill, { width: `${Math.min(100, Math.max(0, pct))}%`, backgroundColor: color }]} />
    </View>
  );
});

const MiniStat = memo(({ label, value, tone, quad }: { label: string; value: string; tone: Tone; quad?: boolean }) => {
  const styles = useThemedStyles(makeStyles);
  const t = useTone()(tone);
  return (
    <View style={[styles.mini, quad && styles.mini4, { backgroundColor: t.bg }]}>
      <Text style={[styles.miniValue, { color: t.fg }]}>{value}</Text>
      <Text style={[styles.miniLabel, { color: t.fg }]} numberOfLines={1}>{label}</Text>
    </View>
  );
});

const BigStat = memo(({ label, value, tint, icon }: { label: string; value: string; tint: Tint; icon: string }) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const t = getTint(colors, tint);
  const Icon = ICON_REGISTRY[icon] ?? GridIcon;
  return (
    <View style={[styles.stat, { backgroundColor: t.tile, borderLeftColor: t.fg }]}>
      <View style={styles.flex}>
        <Text style={styles.statLabel} numberOfLines={1}>{label}</Text>
        <Text style={styles.statValue} numberOfLines={1}>{value}</Text>
      </View>
      <View style={[styles.statIcon, { backgroundColor: t.bg }]}>
        <Icon color={t.fg} size={18} />
      </View>
    </View>
  );
});

const Stars = ({ n }: { n: number }) => {
  const { colors } = useAppThemeContext();
  return (
    <Text style={{ fontSize: 16, color: colors.badge }}>
      {'★'.repeat(n)}
      <Text style={{ color: colors.border }}>{'★'.repeat(5 - n)}</Text>
    </Text>
  );
};

/* ---------- tab panels ---------- */

const OverviewTab = ({ emp, p }: { emp: Employee; p: EmployeeProfile }) => {
  const styles = useThemedStyles(makeStyles);
  // GET hr/employees/{id}/attendance  +  GET hr/employees/{id}/leaves (for the stat cards)
  const attLoad = useHrLoad(signal => HrService.employeeAttendance(emp.id, { perPage: 100, ...currentMonthRange() }, signal), [emp.id]);
  const leaveLoad = useHrLoad(signal => HrService.employeeLeaves(emp.id, signal), [emp.id]);
  const att = attLoad.data?.items ?? [];
  const present = att.filter(a => a.status === 'Present' || a.status === 'Late').length;
  const el = leaveLoad.data?.balances.find(b => b.label === 'Earned Leave');
  return (
    <>
      <View style={styles.statGrid}>
        <BigStat label="Tenure" value={tenureText(emp.joined)} tint="blue" icon="clock" />
        <BigStat label="Monthly gross" value={emp.monthlyGross ? formatRupees(emp.monthlyGross) : '-'} tint="orange" icon="receipt" />
        <BigStat label="Present this month" value={attLoad.data ? String(present) : '-'} tint="green" icon="calendar" />
        <BigStat label="Leave balance (EL)" value={el ? String(el.total - el.used) : '-'} tint="primary" icon="refresh" />
      </View>
      <Section title="Personal" icon={UserIcon}>
        <Row2><Field label="Gender" value={p.gender} /><Field label="Date of birth" value={p.dob} /></Row2>
        <Row2><Field label="Blood group" value={p.bloodGroup} /><Field label="Mobile" value={emp.mobile} /></Row2>
        <Row2><Field label="Secondary mobile" value={p.secondaryMobile} /><Field label="Emergency" value={p.emergency} /></Row2>
        <Field label="Email" value={p.email} />
        <Field label="Address" value={p.address} />
      </Section>
      <Section title="Job" icon={BuildingIcon}>
        <Row2><Field label="Employee code" value={emp.code} /><Field label="Joining date" value={emp.joined} /></Row2>
        <Row2><Field label="Employment type" value={p.employmentType} /><Field label="Reporting to" value={p.reportingTo} /></Row2>
        <Row2><Field label="Department" value={emp.department} /><Field label="Branch" value={emp.branch} /></Row2>
      </Section>
      {p.referral && (
      <Section title="Referral" icon={UserIcon}>
        <Row2><Field label="Source" value={p.referral.source} /><Field label="Referred by" value={p.referral.referredBy} /></Row2>
        <Field label="Referrer mobile" value={p.referral.referrerMobile} />
      </Section>
      )}
      {p.statutory && (
      <Section title="Statutory & Bank" icon={IdCardIcon}>
        <Row2><Field label="PAN" value={p.statutory.pan} /><Field label="Aadhaar" value={p.statutory.aadhaar} /></Row2>
        <Row2><Field label="UAN" value={p.statutory.uan} /><Field label="Bank" value={p.statutory.bank} /></Row2>
        <Row2><Field label="Account no" value={p.statutory.accountNo} /><Field label="IFSC" value={p.statutory.ifsc} /></Row2>
      </Section>
      )}
      {p.kyc && (
      <Section title="KYC Documents" icon={ShieldIcon} badge={String(p.kyc.length)}>
        {p.kyc.length === 0 ? (
          <Empty text="No documents uploaded." />
        ) : (
          p.kyc.map((d, i) => (
            <View key={`${d.name}-${i}`} style={styles.docRow}>
              <View style={styles.docIcon}><IdCardIcon color="#fff" size={16} /></View>
              <View style={styles.flex}>
                <Text style={styles.docName}>{d.name}</Text>
                <Text style={styles.muted2}>{d.size}</Text>
              </View>
            </View>
          ))
        )}
      </Section>
      )}
    </>
  );
};

const SalaryTab = ({ emp }: { emp: Employee }) => {
  const styles = useThemedStyles(makeStyles);
  // Only gross and CTC come from GET hr/employees/{id}; the API has no earnings/deductions split or net pay.
  return (
    <View style={styles.netCard}>
      <View style={styles.netCircle} />
      <Text style={styles.netLabel}>MONTHLY GROSS</Text>
      <Text style={styles.netValue}>{emp.monthlyGross ? formatRupees(emp.monthlyGross) : '-'}</Text>
      <Text style={styles.netSub}>CTC {emp.annualCtc ? formatRupees(emp.annualCtc) : '-'} / yr</Text>
    </View>
  );
};

const AttendanceTab = ({ emp }: { emp: Employee }) => {
  const styles = useThemedStyles(makeStyles);
  const tone = useTone();
  // GET hr/employees/{id}/attendance
  const load = useHrLoad(signal => HrService.employeeAttendance(emp.id, { perPage: 100 }, signal), [emp.id]);
  const rows = useMemo(() => load.data?.items ?? [], [load.data]);
  const count = (s: AttendanceStatus) => String(rows.filter(r => r.status === s).length);
  return (
    <>
      {load.loading || load.error ? <HrStatus loading={load.loading} error={load.error} onRetry={load.reload} /> : null}
      <View style={styles.miniGrid}>
        <MiniStat label="Present" value={count('Present')} tone="green" />
        <MiniStat label="Late" value={count('Late')} tone="orange" />
        <MiniStat label="Half day" value={count('Half Day')} tone="purple" />
        <MiniStat label="Absent" value={count('Absent')} tone="red" />
        <MiniStat label="On leave" value={count('On Leave')} tone="blue" />
      </View>
      <Text style={styles.groupTitle}>Recent days</Text>
      {rows.length === 0 && !load.loading && !load.error ? <Empty text="No attendance yet." /> : null}
      {rows.map(r => {
        const t = tone(ATT_TONE[r.status]);
        return (
          <Card key={r.date} style={styles.rowCard}>
            <View style={[styles.dateBox, { backgroundColor: t.bg }]}>
              <Text style={[styles.dateDay, { color: t.fg }]}>{r.dd}</Text>
              <Text style={[styles.dateWk, { color: t.fg }]}>{r.day}</Text>
            </View>
            <View style={styles.flex}>
              <Text style={styles.rowTitle}>{r.checkIn} → {r.checkOut}</Text>
              <Text style={styles.muted2}>{r.hours !== '-' ? `${r.hours} worked` : 'No check-in'}{r.remarks ? ` · ${r.remarks}` : ''}</Text>
            </View>
            <Pill label={r.status} tone={ATT_TONE[r.status]} />
          </Card>
        );
      })}
    </>
  );
};

const LeaveTab = ({ emp }: { emp: Employee }) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  // GET hr/employees/{id}/leaves
  const load = useHrLoad(signal => HrService.employeeLeaves(emp.id, signal), [emp.id]);
  const leaves = load.data?.items ?? [];
  const balances = load.data?.balances ?? [];
  const tone: Record<string, Tone> = { Approved: 'green', Pending: 'orange', Rejected: 'red' };
  return (
    <>
      {load.loading || load.error ? <HrStatus loading={load.loading} error={load.error} onRetry={load.reload} /> : null}
      <View style={styles.statGrid}>
        {balances.map(b => (
          <View key={b.label} style={styles.balance}>
            <Text style={styles.statLabel}>{b.label}</Text>
            <Text style={styles.balanceValue}>
              {b.total - b.used}
              <Text style={styles.balanceTotal}> / {b.total}</Text>
            </Text>
            <Bar pct={b.total ? ((b.total - b.used) / b.total) * 100 : 0} color={colors.primary} />
          </View>
        ))}
      </View>
      <Text style={styles.groupTitle}>Requests</Text>
      {leaves.length === 0 && !load.loading && !load.error ? <Empty text="No leave or permission requests." /> : null}
      {leaves.map(l => (
        <Card key={l.id} style={styles.gap8}>
          <View style={styles.between}>
            <Text style={styles.rowTitle}>{l.type}</Text>
            <Pill label={l.status} tone={tone[l.status]} />
          </View>
          <View style={styles.between}>
            <View style={styles.inline}>
              <CalendarIcon color={colors.primary} size={14} />
              <Text style={styles.lineLabel}>{l.from}{l.to !== l.from ? `  →  ${l.to}` : ''}</Text>
            </View>
            {l.days > 0 ? <Text style={styles.daysTag}>{l.days} day{l.days > 1 ? 's' : ''}</Text> : null}
          </View>
          <Text style={styles.muted2}>{l.reason}</Text>
        </Card>
      ))}
    </>
  );
};

const PayslipsTab = ({ emp }: { emp: Employee }) => {
  const styles = useThemedStyles(makeStyles);
  // GET hr/employees/{id}/payslips
  const load = useHrLoad(signal => HrService.payslips(emp.id, signal), [emp.id]);
  const slips = load.data?.items ?? [];
  return (
    <>
      {load.loading || load.error ? <HrStatus loading={load.loading} error={load.error} onRetry={load.reload} /> : null}
      {slips.length === 0 && !load.loading && !load.error ? <Empty text="No payslips yet - run payroll for a month." /> : null}
      {slips.map(s => (
        <Card key={s.id} style={styles.gap8}>
          <View style={styles.between}>
            <Text style={styles.rowTitle}>{s.month}</Text>
            <Pill label={s.status} tone={s.status === 'Paid' ? 'green' : 'orange'} />
          </View>
          <Text style={styles.payNet}>{formatRupees(s.net)}</Text>
          <Text style={styles.muted2}>Net pay</Text>
          <View style={styles.slipRow}>
            <View style={styles.flex}><Text style={styles.fieldLabel}>Paid days</Text><Text style={styles.fieldValue}>{s.paidDays}</Text></View>
            <View style={styles.flex}><Text style={styles.fieldLabel}>Gross</Text><Text style={styles.fieldValue}>{formatRupees(s.gross)}</Text></View>
            <View style={styles.flex}><Text style={styles.fieldLabel}>Deductions</Text><Text style={styles.fieldValue}>{formatRupees(s.deductions)}</Text></View>
          </View>
        </Card>
      ))}
    </>
  );
};

const AppraisalsTab = ({ emp }: { emp: Employee }) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  // GET hr/employees/{id}/appraisals
  const load = useHrLoad(signal => HrService.employeeAppraisals(emp.id, signal), [emp.id]);
  const apps = load.data?.items ?? [];
  const bonus = load.data?.bonuses ?? [];
  return (
    <>
      {load.loading || load.error ? <HrStatus loading={load.loading} error={load.error} onRetry={load.reload} /> : null}
      <Text style={styles.groupTitle}>Appraisals</Text>
      {apps.length === 0 && !load.loading && !load.error ? <Empty text="No appraisals yet." /> : null}
      {apps.map(a => (
        <Card key={a.id} style={styles.gap8}>
          <View style={styles.between}>
            <Text style={styles.rowTitle}>{a.cycle}</Text>
            <Pill label={a.status} tone={a.status === 'Approved' ? 'green' : 'orange'} />
          </View>
          <Stars n={a.rating} />
          <View style={styles.between}>
            <Text style={styles.fieldLabel}>KPI score</Text>
            <Text style={styles.fieldValue}>{a.kpi}%</Text>
          </View>
          <Bar pct={a.kpi} color={colors.brandGreen} />
          <View style={styles.slipRow}>
            <View style={styles.flex}><Text style={styles.fieldLabel}>Increment</Text><Text style={[styles.fieldValue, { color: colors.successText }]}>+{a.incrementPct}%</Text></View>
            <View style={[styles.flex, styles.flex2]}><Text style={styles.fieldLabel}>Old → new gross</Text><Text style={styles.fieldValue}>{formatRupees(a.oldGross)} → {formatRupees(a.newGross)}</Text></View>
          </View>
          <Text style={styles.muted2}>Effective {a.effective}</Text>
        </Card>
      ))}
      <Text style={styles.groupTitle}>Bonus</Text>
      {bonus.length === 0 && !load.loading && !load.error ? <Empty text="No bonus records." /> : null}
      {bonus.map(b => (
        <Card key={b.id} style={styles.rowCard}>
          <View style={[styles.dateBox, { backgroundColor: colors.tintPurpleBg }]}>
            <Text style={{ fontSize: 22 }}>🎁</Text>
          </View>
          <View style={styles.flex}>
            <Text style={styles.rowTitle}>{b.type}</Text>
            <Text style={styles.muted2}>{b.reason} · {b.payMonth}</Text>
          </View>
          <View style={styles.lineRight}>
            <Text style={styles.lineValue}>{formatRupees(b.amount)}</Text>
            <Pill label={b.status} tone={b.status === 'Paid' ? 'green' : 'blue'} />
          </View>
        </Card>
      ))}
    </>
  );
};

const TasksTab = ({ emp }: { emp: Employee }) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  // GET hr/employees/{id}/tasks
  const load = useHrLoad(signal => HrService.employeeTasks(emp.id, signal), [emp.id]);
  const tasks = load.data?.items ?? [];
  const done = tasks.filter(t => t.status === 'Completed').length;
  const tone: Record<string, Tone> = { Completed: 'green', 'In progress': 'blue', Overdue: 'red' };
  const bar: Record<string, string> = { Completed: colors.brandGreen, 'In progress': colors.primary, Overdue: colors.error };
  return (
    <>
      {load.loading || load.error ? <HrStatus loading={load.loading} error={load.error} onRetry={load.reload} /> : null}
      <View style={styles.miniGrid}>
        <MiniStat label="Tasks" value={String(tasks.length)} tone="blue" quad />
        <MiniStat label="Completed" value={`${Math.round((done / Math.max(1, tasks.length)) * 100)}%`} tone="green" quad />
        <MiniStat label="In progress" value={String(tasks.filter(t => t.status === 'In progress').length)} tone="orange" quad />
        <MiniStat label="Overdue" value={String(tasks.filter(t => t.status === 'Overdue').length)} tone="red" quad />
      </View>
      <Text style={styles.groupTitle}>Tasks</Text>
      {tasks.length === 0 && !load.loading && !load.error ? <Empty text="No tasks logged yet." /> : null}
      {tasks.map(t => (
        <Card key={t.id} style={styles.gap8}>
          <View style={styles.between}>
            <Text style={[styles.rowTitle, styles.flex]} numberOfLines={2}>{t.title}</Text>
            <Pill label={t.status} tone={tone[t.status]} />
          </View>
          <Bar pct={t.progress} color={bar[t.status]} />
          <View style={styles.between}>
            <Text style={styles.muted2}>{t.metric}</Text>
            <Text style={styles.muted2}>Due {t.due}</Text>
          </View>
        </Card>
      ))}
    </>
  );
};

/**
 * Employee "View": hero header (avatar, status, chips, call / mail buttons), floating quick-stat strip,
 * scrollable tabs, card-based panels (all data from the API).
 */
const EmployeeDetailScreen = ({ route, navigation }: ScreenProps<'EmployeeDetail'>) => {
  const { colors } = useAppThemeContext();
  const styles = useThemedStyles(makeStyles);
  const [tab, setTab] = useState<DetailTabKey>('overview');
  const [refreshKey, setRefreshKey] = useState(0);
  const insets = useSafeAreaInsets();

  // GET hr/employees/{id}  +  GET hr/employees/{id}/profile
  const id = route.params.employeeId;
  const empLoad = useHrLoad(signal => HrService.employee(id, signal), [id]);
  const profLoad = useHrLoad(signal => HrService.profile(id, signal), [id]);
  const emp = empLoad.data ?? undefined;
  const p = profLoad.data ?? undefined;
  if (!emp || !p) {
    const loading = empLoad.loading || profLoad.loading;
    const error = empLoad.error ?? profLoad.error;
    return (
      <SafeAreaView style={styles.center}>
        {loading || error ? (
          <HrStatus
            loading={loading}
            error={error}
            onRetry={() => {
              empLoad.reload();
              profLoad.reload();
            }}
          />
        ) : (
          <Text style={styles.muted}>Employee not found.</Text>
        )}
      </SafeAreaView>
    );
  }
  const st = getTint(colors, STATUS_TINT[emp.status] ?? 'primary');
  const chips = [
    { icon: IdCardIcon, text: emp.code },
    { icon: BuildingIcon, text: emp.branch },
    { icon: UserIcon, text: p.employmentType },
    { icon: CalendarIcon, text: emp.joined ? `Since ${emp.joined}` : '' },
  ].filter(c => !!c.text);
  const quick = [
    { label: 'Tenure', value: tenureText(emp.joined) },
    { label: 'Gross / mo', value: emp.monthlyGross ? formatRupees(emp.monthlyGross) : '-' },
    { label: 'Dept', value: emp.department || '-' },
  ];

  const panel = () => {
    switch (tab) {
      case 'overview': return <OverviewTab emp={emp} p={p} />;
      case 'salary': return <SalaryTab emp={emp} />;
      case 'attendance': return <AttendanceTab emp={emp} />;
      case 'leave': return <LeaveTab emp={emp} />;
      case 'payslips': return <PayslipsTab emp={emp} />;
      case 'appraisals': return <AppraisalsTab emp={emp} />;
      default: return <TasksTab emp={emp} />;
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        stickyHeaderIndices={[2]}
        refreshControl={
          <RefreshControl
            refreshing={empLoad.refreshing || profLoad.refreshing}
            onRefresh={() => {
              empLoad.refresh();
              profLoad.refresh();
              setRefreshKey(k => k + 1); // remount the active tab so it reloads too
            }}
          />
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 24 }]}
      >
        {/* 0: hero */}
        <SafeAreaView edges={['top']} style={styles.head}>
          <View style={styles.headCircle} />
          <View style={styles.headCircle2} />
          <View style={styles.topRow}>
            <Text style={styles.topTitle}>Employee Profile</Text>
            <Pressable onPress={navigation.goBack} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close" style={styles.closeBtn}>
              <CloseIcon color={colors.onPrimary} size={18} />
            </Pressable>
          </View>

          <View style={styles.headRow}>
            <View style={styles.avatarRing}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{emp.name[0]?.toUpperCase()}</Text>
              </View>
              <View style={[styles.onlineDot, { backgroundColor: st.fg }]} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.name} numberOfLines={1}>{emp.name}</Text>
              <Text style={styles.role} numberOfLines={1}>{[emp.designation, emp.department].filter(Boolean).join(' · ') || '-'}</Text>
              <View style={[styles.badge, { backgroundColor: st.bg }]}>
                <Text style={[styles.badgeText, { color: st.fg }]}>{emp.status.toUpperCase()}</Text>
              </View>
            </View>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {chips.map(c => (
              <View key={c.text} style={styles.chip}>
                <c.icon color={colors.onPrimary} size={13} />
                <Text style={styles.chipText}>{c.text}</Text>
              </View>
            ))}
          </ScrollView>

          <View style={styles.contactRow}>
            {emp.mobile ? (
              <Pressable style={styles.contact} onPress={() => Linking.openURL(`tel:${emp.mobile}`)} accessibilityRole="button">
                <PhoneIcon color={colors.primary} size={16} />
                <Text style={styles.contactText}>Call {emp.mobile}</Text>
              </Pressable>
            ) : null}
            {p.email ? (
              <Pressable style={styles.contactRound} onPress={() => Linking.openURL(`mailto:${p.email}`)} accessibilityRole="button" accessibilityLabel="Email">
                <MailIcon color={colors.primary} size={18} />
              </Pressable>
            ) : null}
          </View>
        </SafeAreaView>

        {/* 1: floating quick stats */}
        <View style={styles.quickWrap}>
          <View style={styles.quick}>
            {quick.map((q, i) => (
              <View key={q.label} style={[styles.quickItem, i > 0 && styles.quickDiv]}>
                <Text style={styles.quickValue} numberOfLines={1} adjustsFontSizeToFit>{q.value}</Text>
                <Text style={styles.quickLabel}>{q.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* 2: sticky tab strip */}
        <View style={styles.tabBar}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
            {DETAIL_TABS.map(t => {
              const on = t.key === tab;
              const Icon = ICON_REGISTRY[t.icon] ?? GridIcon;
              return (
                <Pressable
                  key={t.key}
                  onPress={() => setTab(t.key)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                  style={[styles.tab, on && styles.tabOn]}
                >
                  <Icon color={on ? colors.onPrimary : colors.textSecondary} size={15} />
                  <Text style={[styles.tabText, on && styles.tabTextOn]}>{t.label}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* 3: panel */}
        <View key={`${tab}-${refreshKey}`} style={styles.body}>{panel()}</View>
      </ScrollView>
    </View>
  );
};

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    flex2: { flex: 2 },
    screen: { flex: 1, backgroundColor: c.background },
    scroll: { paddingBottom: 12 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.background },
    muted: { fontSize: 13, color: c.textSecondary, textAlign: 'center' },
    muted2: { fontSize: 12, color: c.textSecondary, marginTop: 2 },
    bold: { fontWeight: '800' },
    gap8: { gap: 8 },
    between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
    inline: { flexDirection: 'row', alignItems: 'center', gap: 6 },

    /* hero */
    head: { backgroundColor: c.primary, paddingHorizontal: 16, paddingBottom: 38, overflow: 'hidden', borderBottomLeftRadius: 26, borderBottomRightRadius: 26 },
    headCircle: { position: 'absolute', top: -70, right: -50, width: 220, height: 220, borderRadius: 110, backgroundColor: 'rgba(255,255,255,0.10)' },
    headCircle2: { position: 'absolute', bottom: -60, left: -40, width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(255,255,255,0.07)' },
    topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 },
    topTitle: { fontSize: 13, fontWeight: '700', letterSpacing: 1, color: c.onPrimaryMuted, textTransform: 'uppercase' },
    closeBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: c.headerButtonBg, borderWidth: 1, borderColor: c.headerButtonBorder, alignItems: 'center', justifyContent: 'center' },
    headRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8 },
    avatarRing: { width: 68, height: 68, borderRadius: 34, borderWidth: 3, borderColor: 'rgba(255,255,255,0.5)', alignItems: 'center', justifyContent: 'center' },
    avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#FBE7A6', alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 22, fontWeight: '800', color: c.primarySoftText },
    onlineDot: { position: 'absolute', right: 2, bottom: 4, width: 16, height: 16, borderRadius: 8, borderWidth: 3, borderColor: c.primary },
    name: { fontSize: 19, fontWeight: '800', color: c.onPrimary },
    role: { fontSize: 13, color: c.onPrimaryMuted, marginTop: 2 },
    badge: { alignSelf: 'flex-start', marginTop: 6, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10 },
    badgeText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.6 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
    chip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, height: 26, borderRadius: 13, backgroundColor: c.headerCardBg, borderWidth: 1, borderColor: c.headerCardBorder },
    chipText: { fontSize: 11, fontWeight: '700', color: c.onPrimary },
    contactRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
    contact: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 38, borderRadius: 19, backgroundColor: c.surface },
    contactText: { fontSize: 13, fontWeight: '800', color: c.primary },
    contactRound: { width: 38, height: 38, borderRadius: 19, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' },

    /* quick stats */
    quickWrap: { paddingHorizontal: 16, marginTop: -24, zIndex: 2 },
    quick: { flexDirection: 'row', backgroundColor: c.surface, borderRadius: 18, paddingVertical: 10, elevation: 4, shadowColor: c.shadow, shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
    quickItem: { flex: 1, alignItems: 'center', paddingHorizontal: 6 },
    quickDiv: { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: c.border },
    quickValue: { fontSize: 15, fontWeight: '800', color: c.primarySoftText },
    quickLabel: { fontSize: 11, color: c.textSecondary, marginTop: 2, fontWeight: '600' },

    /* tabs */
    tabBar: { backgroundColor: c.background, marginTop: 8 },
    tabs: { paddingHorizontal: 16, paddingVertical: 8, gap: 6 },
    tab: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, height: 34, borderRadius: 17, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    tabOn: { backgroundColor: c.primary, borderColor: c.primary },
    tabText: { fontSize: 12, fontWeight: '600', color: c.textSecondary },
    tabTextOn: { color: c.onPrimary, fontWeight: '700' },

    body: { paddingHorizontal: 16, paddingTop: 2, paddingBottom: 12, gap: 10 },

    /* generic card pieces */
    card: { padding: 14, borderRadius: 18, backgroundColor: c.surface, gap: 12 },
    rowCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    sectionIcon: { width: 32, height: 32, borderRadius: 11, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
    sectionTitle: { fontSize: 15, fontWeight: '800', color: c.primarySoftText },
    countBadge: { minWidth: 24, paddingHorizontal: 8, height: 22, borderRadius: 11, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
    countText: { fontSize: 12, fontWeight: '800', color: c.primarySoftText },
    row2: { flexDirection: 'row', gap: 12 },
    field: { flex: 1, borderLeftWidth: 3, borderLeftColor: c.primarySoft, paddingLeft: 10 },
    fieldLabel: { fontSize: 10, fontWeight: '700', color: c.textSecondary, textTransform: 'uppercase', letterSpacing: 0.4 },
    fieldValue: { fontSize: 14, fontWeight: '700', color: c.text, marginTop: 2 },
    dashed: { padding: 18, borderRadius: 14, borderWidth: 1, borderStyle: 'dashed', borderColor: c.border },
    groupTitle: { fontSize: 15, fontWeight: '800', color: c.primarySoftText, marginTop: 4 },
    rowTitle: { fontSize: 14, fontWeight: '800', color: c.text },

    pill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, height: 24, borderRadius: 12 },
    pillDot: { width: 6, height: 6, borderRadius: 3 },
    pillText: { fontSize: 11, fontWeight: '800' },

    bar: { height: 6, borderRadius: 3, backgroundColor: c.mutedChip, overflow: 'hidden' },
    barFill: { height: 6, borderRadius: 3 },

    statGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
    stat: { width: '48%', flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 16, borderLeftWidth: 4 },
    statIcon: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    statLabel: { fontSize: 10, fontWeight: '800', color: c.textSecondary, textTransform: 'uppercase', letterSpacing: 0.4 },
    statValue: { fontSize: 17, fontWeight: '800', color: c.text, marginTop: 4 },

    miniGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8 },
    mini: { width: '31%', paddingVertical: 9, paddingHorizontal: 6, borderRadius: 14, alignItems: 'center' },
    mini4: { width: '23%' },
    miniValue: { fontSize: 17, fontWeight: '800' },
    miniLabel: { fontSize: 10, fontWeight: '700', marginTop: 1 },

    dateBox: { width: 48, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
    dateDay: { fontSize: 18, fontWeight: '800' },
    dateWk: { fontSize: 10, fontWeight: '800', textTransform: 'uppercase' },

    docRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 14, backgroundColor: c.subtleBackground },
    docIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
    docName: { fontSize: 13, fontWeight: '700', color: c.text },

    /* salary */
    netCard: { backgroundColor: c.primary, borderRadius: 20, padding: 18, overflow: 'hidden' },
    netCircle: { position: 'absolute', top: -40, right: -30, width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(255,255,255,0.12)' },
    netLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 1, color: c.onPrimaryMuted },
    netValue: { fontSize: 32, fontWeight: '800', color: c.onPrimary, marginTop: 4 },
    netSub: { fontSize: 12, color: c.onPrimaryMuted, marginTop: 4 },
    stack: { flexDirection: 'row', height: 12, borderRadius: 6, overflow: 'hidden', gap: 2 },
    line: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    lineTotal: { paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
    legend: { width: 10, height: 10, borderRadius: 5 },
    lineLabel: { fontSize: 13, color: c.text, fontWeight: '600' },
    lineRight: { alignItems: 'flex-end' },
    lineValue: { fontSize: 14, fontWeight: '700', color: c.text },

    /* leave / payslips */
    balance: { width: '48%', padding: 12, borderRadius: 16, backgroundColor: c.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: c.border, gap: 6 },
    balanceValue: { fontSize: 22, fontWeight: '800', color: c.primarySoftText },
    balanceTotal: { fontSize: 13, fontWeight: '600', color: c.textSecondary },
    daysTag: { fontSize: 12, fontWeight: '800', color: c.primary },
    payNet: { fontSize: 26, fontWeight: '800', color: c.primarySoftText },
    slipRow: { flexDirection: 'row', gap: 8, padding: 10, borderRadius: 12, backgroundColor: c.subtleBackground },

  });

export default memo(EmployeeDetailScreen);
