// Pure decision for how a Meeting Archive run ends, so "nothing to do" and
// "every attempt crashed" are not both a silent exit 0.

/**
 * @param {{attempted:number, succeeded:number, failed:number}} counts
 *   attempted: jobs the run tried (after the LIMIT); succeeded: jobs that
 *   produced a result or were deliberately skipped (still live); failed: jobs
 *   that threw.
 * @returns {{status:"no_new_videos"|"ok"|"partial"|"all_failed", exitCode:number, message:string}}
 */
export function decideOutcome({ attempted = 0, succeeded = 0, failed = 0 } = {}) {
  if (attempted === 0) {
    return { status: "no_new_videos", exitCode: 0, message: "No new videos to process." };
  }
  if (failed >= attempted) {
    return {
      status: "all_failed",
      exitCode: 1,
      message: `All ${attempted} attempted video(s) failed; nothing was archived. See the errors above.`,
    };
  }
  if (failed > 0) {
    return {
      status: "partial",
      exitCode: 0,
      message: `${succeeded} of ${attempted} video(s) processed; ${failed} failed.`,
    };
  }
  return { status: "ok", exitCode: 0, message: `${succeeded} of ${attempted} video(s) processed.` };
}
