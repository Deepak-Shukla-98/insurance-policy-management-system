import { Worker } from "node:worker_threads";

const WORKER_COUNT = 2;

class ImportWorkerPool {
  constructor(size = WORKER_COUNT) {
    this.size = size;
    this.workers = [];
    this.queue = [];
    this.nextBatchId = 1;
    this.isClosing = false;

    this.startWorkers();
  }

  startWorkers() {
    for (let i = 0; i < this.size; i++) {
      this.createWorker();
    }
  }

  createWorker() {
    const slot = {
      worker: new Worker(
        new URL("../worker/import.worker.js", import.meta.url),
      ),
      busy: false,
      failed: false,
      currentTask: null,
    };

    this.workers.push(slot);

    slot.worker.on("message", (result) => {
      const task = slot.currentTask;

      if (!task) return;

      if (result.batchId !== task.batchId) {
        task.reject(new Error("Worker returned an unexpected batch ID"));
      } else {
        task.resolve(result);
      }

      slot.currentTask = null;
      slot.busy = false;

      this.processQueue();
    });

    slot.worker.on("error", (error) => {
      slot.failed = true;

      if (slot.currentTask) {
        slot.currentTask.reject(error);
        slot.currentTask = null;
      }

      slot.busy = false;
    });

    slot.worker.on("exit", (code) => {
      if (this.isClosing) return;

      if (slot.currentTask) {
        slot.currentTask.reject(
          new Error(`Worker exited unexpectedly with code ${code}`),
        );
        slot.currentTask = null;
      }

      this.workers = this.workers.filter((workerSlot) => workerSlot !== slot);

      if (!this.isClosing) {
        this.createWorker();
        this.processQueue();
      }
    });
  }

  processBatch(rows) {
    if (this.isClosing) {
      return Promise.reject(new Error("Worker pool is closing"));
    }

    return new Promise((resolve, reject) => {
      const batchId = this.nextBatchId++;

      this.queue.push({
        batchId,
        rows,
        resolve,
        reject,
      });

      this.processQueue();
    });
  }

  processQueue() {
    if (this.isClosing) return;

    for (const slot of this.workers) {
      if (this.queue.length === 0) break;

      if (slot.busy || slot.failed) continue;

      const task = this.queue.shift();

      slot.busy = true;
      slot.currentTask = task;

      slot.worker.postMessage({
        batchId: task.batchId,
        rows: task.rows,
      });
    }
  }

  async close() {
    this.isClosing = true;

    for (const task of this.queue) {
      task.reject(new Error("Worker pool closed"));
    }

    this.queue = [];

    for (const slot of this.workers) {
      if (slot.currentTask) {
        slot.currentTask.reject(new Error("Worker pool closed"));
        slot.currentTask = null;
      }
    }

    await Promise.all(this.workers.map((slot) => slot.worker.terminate()));

    this.workers = [];
  }
}

const importWorkerPool = new ImportWorkerPool();

export default importWorkerPool;
