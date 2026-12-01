import { describe, it, expect } from 'vitest';
import { PermissionGate } from '../../src/permission/gate.js';
import type { PermissionConfirm } from '../../src/permission/confirm.js';

function autoApprove(): PermissionConfirm {
  return { ask: async () => 'approved' } as PermissionConfirm;
}

describe('PermissionGate', () => {
  it('allows low-risk tools without confirmation', async () => {
    const gate = new PermissionGate();
    const decision = await gate.checkTool({ name: 'search_knowledge', input: {} }, 'session-1');
    expect(decision.allowed).toBe(true);
    expect(decision.confirmedBy).toBe('rule');
  });

  it('denies unknown tools by default (default-deny)', async () => {
    const gate = new PermissionGate();
    const decision = await gate.checkTool({ name: 'dangerous_tool', input: {} }, 'session-1');
    expect(decision.allowed).toBe(false);
  });

  it('requires confirmation for medium-risk tools', async () => {
    const gate = new PermissionGate(undefined, autoApprove());
    const decision = await gate.checkTool({ name: 'realtime_interview', input: {} }, 'session-1');
    expect(decision.allowed).toBe(true);
    expect(decision.confirmedBy).toBe('user');
  });

  it('remembers approval for rememberApproval rules', async () => {
    let asks = 0;
    const gate = new PermissionGate(undefined, { ask: async () => { asks++; return 'approved'; } } as PermissionConfirm);
    await gate.checkTool({ name: 'realtime_interview', input: {} }, 's1');
    await gate.checkTool({ name: 'realtime_interview', input: {} }, 's1');
    expect(asks).toBe(1); // 第二次命中 approvalCache，不再询问
  });

  it('records audit entries', async () => {
    const gate = new PermissionGate();
    await gate.checkTool({ name: 'search_knowledge', input: { query: 'rag' } }, 's1');
    const log = gate.getAuditLog('s1');
    expect(log.length).toBeGreaterThan(0);
  });
});
