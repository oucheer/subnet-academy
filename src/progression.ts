export type Progress = { completed: string[]; activities: string[]; xp: number }
export function awardActivity(progress: Progress, id: string): Progress {
  if(progress.activities.includes(id))return progress
  const points = id === 'campaign' ? 90 : id.startsWith('room-') ? 40 : 30
  return { ...progress, activities: [...progress.activities,id], xp: progress.xp + points }
}
/** Competition ranking: equal XP shares a rank, e.g. 1, 2, 2, 4. */
export function rankForXp(rows: {xp:number}[], xp: number) { return 1 + rows.filter(row=>row.xp>xp).length }
