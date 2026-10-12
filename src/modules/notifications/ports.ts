export interface EmailProvider { send(input: { key: string; recipient: string; template: 'welcome' | 'receipt' }): Promise<{ reference: string }> }
export interface AnalyticsProvider { track(input: { key: string; event: string; consented: boolean }): Promise<void> }
export interface AIProvider { generate(input?: string): Promise<string> }
