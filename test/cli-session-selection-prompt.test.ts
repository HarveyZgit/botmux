import { describe, expect, it } from 'vitest';
import { buildNewTopicPrompt } from '../src/core/session-manager.js';
import {
  resolveForkWorkerSpawnGates,
  sessionEffectiveCliId,
  sessionEffectiveCliPathOverride,
} from '../src/core/cli-session-identity.js';

describe('session CLI selection opening prompt', () => {
  it('builds the non-Claude routing context when the selected CLI is Codex', () => {
    const prompt = buildNewTopicPrompt('首轮任务', 'session-codex', 'codex');

    expect(prompt).toContain('<botmux_routing>');
    expect(prompt).toContain('<session_id>session-codex</session_id>');
  });
});

describe('session CLI identity and spawn gates', () => {
  const snapshot = {
    cliLaunchSnapshot: { cliId: 'hermes', cliPathOverride: '/opt/hermes' },
    cliId: 'claude-code',
    cliPathOverride: '/opt/claude',
  };

  it('prefers snapshot cliId and path over session and bot values', () => {
    expect(sessionEffectiveCliId(snapshot, 'claude-code')).toBe('hermes');
    expect(sessionEffectiveCliPathOverride(snapshot, '/opt/bot-claude')).toBe('/opt/hermes');
  });

  it('falls back to session then bot when no snapshot is present', () => {
    expect(sessionEffectiveCliId({ cliId: 'codex' }, 'claude-code')).toBe('codex');
    expect(sessionEffectiveCliPathOverride({ cliPathOverride: '/opt/session' }, '/opt/bot')).toBe('/opt/session');
    expect(sessionEffectiveCliId({}, 'claude-code')).toBe('claude-code');
    expect(sessionEffectiveCliPathOverride({}, '/opt/bot')).toBe('/opt/bot');
  });

  it('keeps the old codexRpcInput formula and bot env for unselected sessions', () => {
    const env = { ANTHROPIC_BASE_URL: 'https://example.test' };
    expect(resolveForkWorkerSpawnGates(false, { codexRpcInput: true, env }, 'hermes', false)).toEqual({
      codexRpcInput: true,
      env,
    });
    expect(resolveForkWorkerSpawnGates(false, { env }, 'codex', true)).toEqual({
      codexRpcInput: true,
      env,
    });
  });

  it('strips env and does not force RPC on an incompatible selected CLI', () => {
    const env = { ANTHROPIC_BASE_URL: 'https://example.test' };
    expect(resolveForkWorkerSpawnGates(true, { codexRpcInput: true, env }, 'hermes', false)).toEqual({
      codexRpcInput: false,
      env: undefined,
    });
    expect(resolveForkWorkerSpawnGates(true, { codexRpcInput: true, env }, 'codex', false)).toEqual({
      codexRpcInput: true,
      env: undefined,
    });
  });
});
