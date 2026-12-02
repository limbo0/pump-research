// Times people read are India Standard Time (owner, 2026-12-02): IST = UTC+05:30 all year (no daylight saving), so a fixed shift is exact.
// Stored values stay as they are: unix seconds in data, ISO UTC in machine-read JSON, and run ids (`runs/YYYYMMDD-HHMM`, UTC collector start)
// because the data branch keys ledgers and early-buyer files by them.
export const IST_OFFSET_SEC = 5.5 * 3600;

const shifted = (unixSec: number) => new Date((unixSec + IST_OFFSET_SEC) * 1000).toISOString();
const nowSec = () => Date.now() / 1000;

/** "2026-12-02 16:58 IST" */
export const istTime = (unixSec: number = nowSec()) => `${shifted(unixSec).slice(0, 16).replace("T", " ")} IST`;
/** "16:58:07" (IST, for log lines) */
export const istClock = (unixSec: number = nowSec()) => shifted(unixSec).slice(11, 19);
/** "2026-12-02" (IST calendar day) */
export const istDay = (unixSec: number) => shifted(unixSec).slice(0, 10);
/** 0–23 (IST) */
export const istHour = (unixSec: number) => new Date((unixSec + IST_OFFSET_SEC) * 1000).getUTCHours();
/** "20261202-1658": report file names (IST) */
export const istStamp = (unixSec: number = nowSec()) => shifted(unixSec).slice(0, 16).replace(/[-:]/g, "").replace("T", "-");
