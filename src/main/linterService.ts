import { error, getInput, setFailed } from '@actions/core';
import { context } from '@actions/github';
import lint from '@commitlint/lint';
import type { LintOptions, LintOutcome } from '@commitlint/types';
import createPreset from 'conventional-changelog-conventionalcommits';
import { createLintConfig, HELP_URL } from './config/commitlint.rules.js';

// The preset's typings declare its return type as `{}`, but it returns { parser, writer, ... }.
const parserOpts = (createPreset() as { parser: LintOptions['parserOpts'] }).parser;

export const prlint = async (): Promise<void> => {
  console.log('prlint: Running');
  try {
    if (!context.payload.pull_request) {
      throw new Error(
        `Unsupported GitHub event: ${context.eventName} - this action only supports pull https://docs.github.com/en/actions/using-workflows/events-that-trigger-workflows#pull_request`,
      );
    }

    const prTitle: unknown = context.payload.pull_request.title;
    if (typeof prTitle !== 'string' || !prTitle.trim()) {
      throw new Error('Pull Request title is missing or empty');
    }
    console.log(`prlint: pull request title: ${prTitle}`);

    const { rules, plugins } = createLintConfig(getInput('jira-prefix') ?? '');
    const lintOutcome: LintOutcome = await lint(prTitle, rules, {
      parserOpts,
      plugins,
      // commitlint's default ignores (merge, revert, fixup!, semver, ...) are meant for commits, not PR titles
      defaultIgnores: false,
    });
    if (!lintOutcome.valid) {
      lintOutcome.errors.forEach((err) => {
        console.error('prlint:', err.message);
        error(`- ${err.message}`);
      });
      setFailed(`Pull Request title does not conform to the conventional commit spec. For help see: ${HELP_URL}`);
    }

    console.log('prlint: Done');
  } catch (error) {
    const errMessage: string = error instanceof Error ? error.message : String(error);
    console.error('prlint:', error);
    setFailed(errMessage);
  }
};
