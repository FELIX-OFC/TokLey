import { ValidationError } from "../core/errors.js";

class SyncQueue {
  constructor(options = {}) {
    const {
      concurrency = 1,
      minIntervalMs = 250
    } = options;

    this.concurrency = Math.max(1, concurrency);
    this.minIntervalMs = Math.max(0, minIntervalMs);
    this.queue = [];
    this.running = 0;
    this.lastRunAt = 0;
  }

  enqueue(taskFn) {
    if (typeof taskFn !== "function") {
      throw new ValidationError("Task must be a function");
    }

    return new Promise((resolve, reject) => {
      this.queue.push({ taskFn, resolve, reject });
      this.#drain();
    });
  }

  async #drain() {
    while (this.running < this.concurrency && this.queue.length > 0) {
      const job = this.queue.shift();
      this.running += 1;

      const elapsed = Date.now() - this.lastRunAt;
      const waitMs = Math.max(0, this.minIntervalMs - elapsed);

      if (waitMs > 0) {
        await new Promise((r) => setTimeout(r, waitMs));
      }

      this.lastRunAt = Date.now();

      job
        .taskFn()
        .then((res) => job.resolve(res))
        .catch((err) => job.reject(err))
        .finally(() => {
          this.running -= 1;
          this.#drain();
        });
    }
  }

  get pendingCount() {
    return this.queue.length;
  }
}

export { SyncQueue };
