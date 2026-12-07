/** Bridge to the local crash log (CrashLogModule.kt) and installJsErrorLogging(). */
import { NativeModules } from 'react-native';

/** State of the local crash log (see CrashLog.kt). */
export interface CrashLogStatus {
  /** Saved reports, newest first, oldest dropped when the log is full. */
  count: number;
  /** A new report arrived since the person last looked or shared. */
  unseen: boolean;
}

interface NativeCrashLogModuleType {
  recordJsError(kind: string, message: string | null, stack: string | null, markUnseen: boolean): Promise<boolean>;
  getStatus(): Promise<CrashLogStatus>;
  markSeen(): Promise<boolean>;
  clear(): Promise<boolean>;
  share(): Promise<boolean>;
}

const NativeCrashLog: NativeCrashLogModuleType | undefined = NativeModules.CrashLogModule;

/**
 * Typed bridge to CrashLogModule.kt. Reports stay on the phone until the person
 * shares them. Outside Android every call is a no-op, never a throw, because this
 * runs inside error handlers.
 */
export const CrashLogBridge = {
  /** `crashed` = true shows the "Die App ist abgestürzt" hint on the next start. */
  async record(kind: string, error: unknown, extraStack?: string, crashed = true): Promise<void> {
    if (!NativeCrashLog) return;
    const err = error instanceof Error ? error : null;
    const message = err ? `${err.name}: ${err.message}` : String(error);
    const stack = [err?.stack, extraStack].filter(Boolean).join('\n\nKomponenten:') || null;
    try {
      await NativeCrashLog.recordJsError(kind, message, stack, crashed);
    } catch {
      // Logging must never throw from an error handler.
    }
  },

  async getStatus(): Promise<CrashLogStatus> {
    if (!NativeCrashLog) return { count: 0, unseen: false };
    return NativeCrashLog.getStatus();
  },

  async markSeen(): Promise<void> {
    if (!NativeCrashLog) return;
    await NativeCrashLog.markSeen();
  },

  async clear(): Promise<void> {
    if (!NativeCrashLog) return;
    await NativeCrashLog.clear();
  },

  /** Opens the share sheet; false when there is no report to send. */
  async share(): Promise<boolean> {
    if (!NativeCrashLog) return false;
    return NativeCrashLog.share();
  },
};

/**
 * For errors the app catches and survives (e.g. a list that failed to load):
 * kept in the report so a later "Fehlerbericht senden" explains odd behaviour,
 * without the crash hint.
 */
export function logHandledError(where: string, error: unknown): void {
  void CrashLogBridge.record(`Abgefangen: ${where}`, error, undefined, false);
}

interface GlobalErrorUtils {
  getGlobalHandler(): (error: unknown, isFatal?: boolean) => void;
  setGlobalHandler(handler: (error: unknown, isFatal?: boolean) => void): void;
}

let installed = false;

/** Records uncaught JS errors, then hands them to React Native's own handler as before. */
export function installJsErrorLogging(): void {
  const utils = (globalThis as { ErrorUtils?: GlobalErrorUtils }).ErrorUtils;
  if (installed || !utils) return;
  installed = true;
  const previous = utils.getGlobalHandler();
  utils.setGlobalHandler((error, isFatal) => {
    void CrashLogBridge.record(isFatal ? 'JS-Fehler (fatal)' : 'JS-Fehler', error, undefined, Boolean(isFatal));
    previous(error, isFatal);
  });
}
