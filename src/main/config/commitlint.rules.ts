import configConventional from '@commitlint/config-conventional';
import { type Plugin, type QualifiedRules, type Rule, RuleConfigSeverity } from '@commitlint/types';

// The config is assembled here rather than with @commitlint/load, because load resolves
// `extends` and `parserPreset` from node_modules at runtime, which the bundled dist does not have.

export const HELP_URL = 'https://github.com/conventional-changelog/commitlint/#what-is-commitlint';

export interface LintConfig {
  rules: QualifiedRules;
  plugins: Record<string, Plugin>;
}

/**
 * Builds the rules: commitlint's conventional config, plus a rule that a scope starting with
 * `scopePrefix` in any case (e.g. `jira-123`) must use it exactly as written (`JIRA-123`).
 * An empty prefix turns that rule off.
 */
export const createLintConfig = (scopePrefix: string): LintConfig => {
  const rules = { ...(configConventional.rules as QualifiedRules) };
  const prefix = scopePrefix.trim();
  if (!prefix) {
    return { rules, plugins: {} };
  }

  const scopePrefixCase: Rule = ({ scope }) => {
    const trimmed = scope?.trim();
    if (!trimmed?.toUpperCase().startsWith(prefix.toUpperCase())) {
      return [true];
    }
    return [trimmed.startsWith(prefix), `scope should have ${prefix} prefix (case-sensitive)`];
  };

  return {
    rules: { ...rules, 'scope-prefix-case': [RuleConfigSeverity.Error, 'always'] },
    plugins: { local: { rules: { 'scope-prefix-case': scopePrefixCase } } },
  };
};
