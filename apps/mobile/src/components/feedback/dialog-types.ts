export const DialogButtonStyle = {
  DEFAULT: 'default',
  CANCEL: 'cancel',
  DESTRUCTIVE: 'destructive',
} as const;

// eslint-disable-next-line @typescript-eslint/no-redeclare -- const + same-named type is intentional
export type DialogButtonStyle = (typeof DialogButtonStyle)[keyof typeof DialogButtonStyle];

export interface DialogButton {
  /** Also the button's key, so unique within its dialog. */
  text: string;
  style?: DialogButtonStyle;
  onPress?: () => void;
}

export interface DialogRequest {
  /** The question or heading; left out where the message says it all. */
  title?: string;
  message?: string;
  /** Without any, the dialog has one OK button. */
  buttons?: readonly DialogButton[];
  /** Runs when the dialog is closed without a button, such as by Android's back button. */
  onDismiss?: () => void;
}
