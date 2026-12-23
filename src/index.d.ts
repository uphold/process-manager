/**
 * A logger with the methods that `process-manager` calls.
 *
 * Each method is called either with a message, or with an object of fields followed by a message, as bunyan-style
 * loggers do, so the signatures are deliberately loose.
 */

interface Logger {
  error(...args: unknown[]): void;
  info(...args: unknown[]): void;
  warn(...args: unknown[]): void;
}

/**
 * A handler for the `drain` or `disconnect` hooks. It is called without arguments.
 */

interface ShutdownHook {
  handler: () => unknown;
  name?: string;
  type: 'disconnect' | 'drain';
}

/**
 * A handler for the `exit` hook. It receives the errors collected until the process exits.
 */

interface ExitHook {
  handler: (errors: Error[]) => unknown;
  name?: string;
  type: 'exit';
}

type Hook = ExitHook | ShutdownHook;

interface ProcessManager {
  /**
   * Whether a shutdown has started. Routines are not started once it has.
   */

  terminating: boolean;

  /**
   * How long, in milliseconds, each hook can take before the shutdown moves on without it.
   */

  timeout: number;

  /**
   * Add a handler for one of the shutdown hooks.
   */

  addHook(hook: Hook): void;

  /**
   * Configure the logger and the hook timeout. The logger must have `info`, `warn` and `error` methods.
   */

  configure(options?: { log?: Logger; timeout?: number | string }): void;

  /**
   * Run all the handlers added for a hook, without starting the shutdown. The `args` are passed to each handler.
   */

  hook(type: Hook['type'], ...args: unknown[]): Promise<void> | undefined;

  /**
   * Run a function repeatedly until the shutdown starts, waiting `interval` milliseconds between runs.
   *
   * The function can return an object with an `interval` property, in milliseconds, to override the interval before
   * its next run. An error thrown or rejected by the function starts the shutdown. The returned promise resolves once
   * the shutdown has started.
   */

  loop(fn: () => unknown, options?: { interval?: number | { asMilliseconds(): number } }): Promise<void>;

  /**
   * Wrap a function so that it can be used as an event listener. An error thrown or rejected by it starts the
   * shutdown, but a successful run does not.
   *
   * The wrapped function resolves to the value returned by `fn`, or to `undefined` if `fn` throws or the shutdown
   * has started.
   */

  on<Args extends unknown[], Result>(
    fn: (...args: Args) => Result
  ): (...args: Args) => Promise<Awaited<Result> | undefined>;

  /**
   * Run a function once and start the shutdown when it finishes, whether it succeeds or throws.
   */

  once(fn: () => unknown): void;

  /**
   * Start the shutdown. Extra calls are ignored, although a given `error` is still saved and passed to the `exit` hook.
   * With `force`, it exits right away, without waiting for running routines or running any hooks.
   */

  shutdown(options?: { error?: unknown; force?: boolean }): Promise<void>;
}

declare const processManager: ProcessManager;

declare namespace processManager {
  export type { ExitHook, Hook, Logger, ProcessManager, ShutdownHook };
}

export = processManager;
