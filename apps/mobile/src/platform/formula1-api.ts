const API_BASE = 'https://api.jolpi.ca/ergast/f1';

type ApiMoment = { date: string; time?: string };

type ApiRace = {
  season: string;
  round: string;
  raceName: string;
  date: string;
  time?: string;
  Circuit: {
    circuitId: string;
    circuitName: string;
    Location: { locality: string; country: string };
  };
};

type ApiDriverStanding = {
  position: string;
  points: string;
  wins: string;
  Driver: {
    driverId: string;
    code?: string;
    givenName: string;
    familyName: string;
  };
  Constructors: { constructorId: string; name: string }[];
};

type RaceResponse = {
  MRData: { RaceTable: { season?: string; Races: ApiRace[] } };
};

type StandingsResponse = {
  MRData: {
    StandingsTable: {
      season?: string;
      StandingsLists: { DriverStandings?: ApiDriverStanding[] }[];
    };
  };
};

export type Formula1Race = {
  id: string;
  season: number;
  round: number;
  name: string;
  circuit: string;
  location: string;
  startsAt: string | null;
  date: string;
};

export type Formula1DriverStanding = {
  id: string;
  position: number;
  code: string;
  name: string;
  team: string;
  points: number;
  wins: number;
};

export type Formula1Snapshot = {
  season: number;
  races: Formula1Race[];
  drivers: Formula1DriverStanding[];
};

function startsAt(moment: ApiMoment) {
  if (!moment.time) return null;
  const value = new Date(`${moment.date}T${moment.time}`);
  return Number.isNaN(value.getTime()) ? null : value.toISOString();
}

async function fetchJson<T>(path: string) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) throw new Error(`Formula 1 data request failed (${response.status})`);
  return (await response.json()) as T;
}

export async function fetchFormula1Snapshot(): Promise<Formula1Snapshot> {
  const [calendar, standings] = await Promise.all([
    fetchJson<RaceResponse>('/current.json'),
    fetchJson<StandingsResponse>('/current/driverstandings.json'),
  ]);
  const races = calendar.MRData.RaceTable.Races.map((race) => ({
    id: `${race.season}-${race.round}`,
    season: Number(race.season),
    round: Number(race.round),
    name: race.raceName,
    circuit: race.Circuit.circuitName,
    location: `${race.Circuit.Location.locality}, ${race.Circuit.Location.country}`,
    startsAt: startsAt({ date: race.date, time: race.time }),
    date: race.date,
  }));
  const drivers =
    standings.MRData.StandingsTable.StandingsLists[0]?.DriverStandings?.map((standing) => ({
      id: standing.Driver.driverId,
      position: Number(standing.position),
      code: standing.Driver.code ?? standing.Driver.familyName.slice(0, 3).toUpperCase(),
      name: `${standing.Driver.givenName} ${standing.Driver.familyName}`,
      team: standing.Constructors[0]?.name ?? 'Independent',
      points: Number(standing.points),
      wins: Number(standing.wins),
    })) ?? [];

  return {
    season: Number(calendar.MRData.RaceTable.season ?? standings.MRData.StandingsTable.season ?? 0),
    races,
    drivers,
  };
}
