/**
 * APP ALERT: the one alert class for the whole app (Android + iOS look the same).
 *
 *   AppAlert.show('Title', 'Message');                          // info, one OK button
 *   AppAlert.show('Log out?', 'Sure?', [                        // same signature as Alert.alert
 *     { text: 'Cancel', style: 'cancel' },
 *     { text: 'Log out', style: 'destructive', onPress: doLogout },
 *   ]);
 *   AppAlert.confirm({ title: 'Approve?', confirmText: 'Approve', onConfirm: approve });
 *
 * <AppAlertHost /> (mounted once in App.tsx) draws it.
 */
export type AlertButtonStyle = 'default' | 'cancel' | 'destructive';
export type AlertTone = 'info' | 'success' | 'warning' | 'danger';

export type AlertButton = {
  text: string;
  style?: AlertButtonStyle;
  onPress?: () => void;
};

export type AlertOptions = {
  /** Tap outside / Android back closes it (default true) */
  cancelable?: boolean;
  onDismiss?: () => void;
  /** Icon + colour. Default: danger if a button is destructive, else info */
  tone?: AlertTone;
};

export type AlertItem = {
  id: number;
  title: string;
  message?: string;
  buttons: AlertButton[];
  cancelable: boolean;
  onDismiss?: () => void;
  tone: AlertTone;
};

type Listener = () => void;

export class AppAlert {
  private static queue: AlertItem[] = [];
  private static listeners = new Set<Listener>();
  private static nextId = 1;

  static show(
    title: string,
    message?: string,
    buttons?: AlertButton[],
    options: AlertOptions = {},
  ) {
    const list = buttons && buttons.length > 0 ? buttons : [{ text: 'OK' }];
    AppAlert.queue.push({
      id: AppAlert.nextId++,
      title,
      message,
      buttons: list,
      cancelable: options.cancelable ?? true,
      onDismiss: options.onDismiss,
      tone: options.tone ?? (list.some(b => b.style === 'destructive') ? 'danger' : 'info'),
    });
    AppAlert.emit();
  }

  /** Cancel + confirm dialog */
  static confirm(opts: {
    title: string;
    message?: string;
    confirmText?: string;
    cancelText?: string;
    destructive?: boolean;
    tone?: AlertTone;
    onConfirm: () => void;
    onCancel?: () => void;
  }) {
    AppAlert.show(
      opts.title,
      opts.message,
      [
        { text: opts.cancelText ?? 'Cancel', style: 'cancel', onPress: opts.onCancel },
        {
          text: opts.confirmText ?? 'OK',
          style: opts.destructive ? 'destructive' : 'default',
          onPress: opts.onConfirm,
        },
      ],
      { tone: opts.tone },
    );
  }

  /* ---------- used by AppAlertHost ---------- */

  static current(): AlertItem | undefined {
    return AppAlert.queue[0];
  }

  static subscribe(listener: Listener) {
    AppAlert.listeners.add(listener);
    return () => {
      AppAlert.listeners.delete(listener);
    };
  }

  /** Close the visible alert, then run the button action (or onDismiss) */
  static close(item: AlertItem, button?: AlertButton) {
    if (AppAlert.queue[0]?.id !== item.id) {
      return;
    }
    AppAlert.queue.shift();
    AppAlert.emit();
    if (button) {
      button.onPress?.();
    } else {
      item.onDismiss?.();
    }
  }

  private static emit() {
    AppAlert.listeners.forEach(l => l());
  }
}
