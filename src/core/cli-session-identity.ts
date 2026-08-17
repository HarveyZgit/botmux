import { RPC_CAPABLE_CLIS } from '../codex-rpc-lifecycle.js';

/** Session fields used to resolve the CLI that should run before spawn freeze. */
export type SessionCliIdentity = {
  cliId?: string;
  cliPathOverride?: string;
  cliLaunchSnapshot?: {
    cliId?: string;
    cliPathOverride?: string | null;
  } | null;
};

/** Snapshot-first CLI id: pending `/cli` selection wins over frozen/session/bot. */
export function sessionEffectiveCliId<T extends string>(
  session: SessionCliIdentity,
  botCliId: T,
): T {
  return (session.cliLaunchSnapshot?.cliId ?? session.cliId ?? botCliId) as T;
}

/** Snapshot-first executable path, then session override, then bot config. */
export function sessionEffectiveCliPathOverride(
  session: SessionCliIdentity,
  botPath?: string,
): string | undefined {
  return session.cliLaunchSnapshot?.cliPathOverride ?? session.cliPathOverride ?? botPath;
}

/**
 * Spawn-time RPC/env gates.
 *
 * Selected (snapshot) sessions keep the fail-closed RPC check and never inherit
 * bot env. Unselected sessions restore the historical `codexRpcInput || default`
 * formula and keep `botCfg.env`.
 */
export function resolveForkWorkerSpawnGates(
  hasSnapshot: boolean,
  botCfg: { codexRpcInput?: boolean; env?: Record<string, string> },
  cliId: string,
  codexRpcInputDefault: boolean,
): { codexRpcInput: boolean; env: Record<string, string> | undefined } {
  return {
    codexRpcInput: hasSnapshot
      ? (botCfg.codexRpcInput === true && RPC_CAPABLE_CLIS.has(cliId)) || codexRpcInputDefault
      : botCfg.codexRpcInput === true || codexRpcInputDefault,
    env: hasSnapshot ? undefined : botCfg.env,
  };
}
