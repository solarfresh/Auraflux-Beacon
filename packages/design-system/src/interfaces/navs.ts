import type { IntentToken } from './theme';

export interface LinkItem {
  label?: string;
  iconName?: string;
  route?: string;
  [key: string]: any;
}

export interface ActionDefinition {
  id: string;
  label: string;
  iconName: string;
  tooltip?: string;
  iconOnly?: boolean;
  intent?: IntentToken;
  disabled?: boolean;
  onClick?: () => void;
}
