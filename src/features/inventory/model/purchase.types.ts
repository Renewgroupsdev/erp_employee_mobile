/** Purchase Management: five tabs (requests, orders, inward, returns, stock & transfer). Tabs, stats, filters and rows all come from the API. */
export type PurchaseTone = 'green' | 'orange' | 'red' | 'blue' | 'purple' | 'gray';

export interface PurchaseTabView {
  key: string;
  label: string;
}

/** One tab of the screen, as the server describes it */
export interface PurchaseTab {
  key: string;
  label: string;
  icon: string;
  /** Small number next to the label (e.g. orders awaiting delivery) */
  badge: number;
  /** Singular word for texts: "request", "order" ... */
  noun: string;
  searchPlaceholder: string;
  /** Toggle inside the tab (GRN / Batch-wise, Stock / Transfers) */
  views: PurchaseTabView[];
  /** Main button of the tab (shown in the screen header), or null */
  action: { label: string; shortLabel: string; route: string } | null;
}

/** One record, ready to draw. The server decides what the facts are for each tab. */
export interface PurchaseRow {
  id: string;
  /** Same as title: used by delete texts of the shared list */
  name: string;
  title: string;
  subtitle: string;
  status?: { label: string; tone: PurchaseTone };
  /** Small extra pill, e.g. priority "Urgent" */
  chip?: { label: string; tone: PurchaseTone };
  facts: { label: string; value: string }[];
  /** Buttons under the card (view, receive, cancel ...). Which ones show is decided by the server. */
  actions?: RowAction[];
}

/**
 * One button of a card. The server decides which buttons a user gets (role / status) and how each looks.
 *  - key 'view' and 'inward' open screens; any other key is sent as POST inventory/purchase/{tab}/{id}/{key}
 *  - icon: a key of ICON_REGISTRY (navigation/dynamic/iconRegistry.tsx)
 *  - confirm: when present, a dialog is shown first (reason: 'required' | 'optional' | 'none')
 */
export interface RowAction {
  key: string;
  label: string;
  tone: PurchaseTone;
  icon?: string;
  /** Opens this screen (e.g. PurchaseApproval) instead of calling the API; it gets { tab, id } */
  screen?: string;
  confirm?: { title: string; message: string; reason: 'required' | 'optional' | 'none' };
}
