import { CallCenterStats } from './branchManager.types';

/** 53 -> "0m 53s", 125 -> "2m 5s", 3700 -> "1h 1m" */
export const formatDuration = (seconds: number): string => {
  const total = Math.max(0, Math.round(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m ${s}s`;
};

export interface CallCenterView {
  /** Answered share of all calls, 0-100 (0 when there were no calls) */
  answerRate: number;
  rateLabel: string;
  /** "32 of 33 calls" */
  answeredCaption: string;
  calls: string;
  missed: string;
  avgTalk: string;
  team: {
    online: number;
    total: number;
    available: number;
    offline: number;
    away: number;
  };
}

/** "Call Center" section numbers. Online = available + away. */
export const buildCallCenter = (cc: CallCenterStats): CallCenterView => {
  const { total, answered, missed, avgTalkSeconds } = cc.calls;
  const { available, offline, away } = cc.team;
  const rate = total > 0 ? Math.round((answered / total) * 100) : 0;

  return {
    answerRate: rate,
    rateLabel: `${rate}%`,
    answeredCaption: `${answered} of ${total} calls`,
    calls: `${total}`,
    missed: `${missed}`,
    avgTalk: formatDuration(avgTalkSeconds),
    team: {
      online: available + away,
      total: available + offline + away,
      available,
      offline,
      away,
    },
  };
};
