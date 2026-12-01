import * as readline from 'node:readline';
import chalk from 'chalk';
import type { ConfirmResult } from './types.js';
import type { RiskLevel } from '../tools/types.js';

export interface ConfirmRequest {
  toolName: string;
  reason: string;
  level: RiskLevel;
  details: string;
}

/** Human-in-the-loop 确认：CLI readline，超时默认拒绝；非交互环境直接拒绝。 */
export class PermissionConfirm {
  private rl: readline.Interface | null = null;
  private readonly timeoutMs: number;

  constructor(timeoutMs = 30000) {
    this.timeoutMs = timeoutMs;
  }

  ask(request: ConfirmRequest): Promise<ConfirmResult> {
    // 非交互环境（服务器/测试）不能挂起等待输入
    if (!process.stdin.isTTY) {
      return Promise.resolve('denied');
    }

    const levelColor: Record<RiskLevel, (s: string) => string> = {
      low: chalk.green,
      medium: chalk.yellow,
      high: chalk.red,
      critical: chalk.bgRed.white,
    };

    const badge = levelColor[request.level](`[${request.level.toUpperCase()}]`);
    console.log(`\n${badge} 权限确认请求`);
    console.log(chalk.dim(`原因: ${request.reason}`));
    console.log(chalk.dim(request.details));
    console.log('');

    return new Promise<ConfirmResult>((resolve) => {
      const timer = setTimeout(() => {
        console.log(chalk.dim('(超时，默认拒绝)'));
        this.rl?.close();
        resolve('timeout');
      }, this.timeoutMs);

      this.rl = readline.createInterface({ input: process.stdin, output: process.stdout });
      this.rl.question(chalk.bold('允许执行? (y/n): '), (answer) => {
        clearTimeout(timer);
        this.rl?.close();
        resolve(answer.toLowerCase().startsWith('y') ? 'approved' : 'denied');
      });
    });
  }
}
