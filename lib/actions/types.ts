export interface ActionState {
  ok?: boolean;
  message?: string;
  errors?: Record<string, string>;
  data?: { codes?: string[]; id?: string; [k: string]: unknown };
}
