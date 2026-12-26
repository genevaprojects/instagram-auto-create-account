import 'server-only'
import { offsetMinutes } from '../engine/clock'
import { currentUser, userDb } from './db'
import { sealBirth, toBirth } from './seal'

/** A signed-in Flow+ member's own birth details, read under their own permissions, as a ready link. */
export async function savedFlowBirth(): Promise<string | null> {
  const user = await currentUser()
  if (!user) return null
  const { data, error } = await (await userDb())!.from('birth_profiles')
    .select('birth_date,birth_time,birth_time_confidence,gender,timezone,birth_longitude_e')
    .eq('user_id', user.id).order('is_primary', { ascending: false, nullsFirst: false }).limit(1).maybeSingle()
  if (error) console.error('flow profile', error.message)
  if (!data) return null
  // Older profiles have a time zone but no longitude. The middle of the zone is the fair guess.
  const zone: string | null = data.timezone === 'UTC' ? null : data.timezone
  const lon = data.birth_longitude_e ?? (zone ? offsetMinutes(Date.now(), zone) / 4 : null)
  const birth = toBirth({
    date: data.birth_date,
    time: data.birth_time_confidence === 'unknown' ? null : data.birth_time,
    gender: data.gender === 'female' ? 'f' : data.gender === 'male' ? 'm' : null,
    zone, lon,
  })
  return birth && sealBirth(birth)
}
