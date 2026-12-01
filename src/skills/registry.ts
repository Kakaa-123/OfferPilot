import type { Skill } from './types.js';

/** Skill 注册表：任务级能力按名字查找，供主循环或命令入口按需调用。 */
export class SkillRegistry {
  private skills = new Map<string, Skill>();

  register(skill: Skill): void {
    if (this.skills.has(skill.name)) {
      throw new Error(`Skill "${skill.name}" already registered`);
    }
    this.skills.set(skill.name, skill);
  }

  get(name: string): Skill | undefined {
    return this.skills.get(name);
  }

  has(name: string): boolean {
    return this.skills.has(name);
  }

  list(): { name: string; description: string }[] {
    return Array.from(this.skills.values()).map((s) => ({ name: s.name, description: s.description }));
  }
}
