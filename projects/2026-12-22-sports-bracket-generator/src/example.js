/** A half-played tournament with byes, for people who want to look around first. */
export const exampleTournament = {
  name: 'Harbour Cup',
  startDate: '2027-06-05',
  endDate: '2027-06-20',
  teams: [
    'Northgate Rovers',
    'Saltmarsh United',
    'Quayside Athletic',
    'Millbrook Town',
    'Old Foundry FC',
    'Lantern Street',
    'Westferry Wanderers',
    'Kestrel Park',
    'Dockers 1908',
    'Hollow Bridge',
  ],
  matches: {
    r0m1: { date: '2027-06-05', scores: [2, 1] },
    r0m5: { date: '2027-06-06', scores: [0, 3] },
    r1m0: { date: '2027-06-12', scores: [1, 2] },
    r1m1: { date: '2027-06-12', scores: [3, 0] },
    r1m2: { date: '2027-06-13', scores: [null, null] },
    r1m3: { date: '2027-06-13', scores: [2, 0] },
    r3m0: { date: '2027-06-20', scores: [null, null] },
  },
};
